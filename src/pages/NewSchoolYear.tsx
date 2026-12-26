import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Section } from '../components/Fields';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { Outcome, Place, PlannedStudent, RollOrder, schoolYearService, YearPlan, YearRun } from '../services/schoolYearService';
import { addDays, formatDate, formatPercent } from '../utils/format';
import { Choice, Choices, classRows, placeLabel, PlaceOption, placeOptions, proposed } from '../utils/schoolYear';

const OUTCOMES: [Outcome, string][] = [['UP', 'Passed: next class'], ['STAYS', 'Same class again'], ['LEAVES', 'Leaves the school']];
const ORDERS: [RollOrder, string][] = [['NAME', 'By name'], ['MARKS', 'By marks, best first'], ['KEEP', 'In the order of last year']];

/** The class of the new year; the usual one comes first, all others after it. */
const PlaceSelect: React.FC<{ label: string; value?: Place | null; usual?: string; options: PlaceOption[]; onChange: (to: Place) => void }> = ({ label, value, usual, options, onChange }) => {
  const { t } = useLang();
  const option = (o: PlaceOption) => <option key={o.label} value={o.label}>{o.fresh ? t('{class} (new)', { class: o.label }) : o.label}</option>;
  return (
    <Form.Select size="sm" aria-label={label} style={{ minWidth: 110 }} value={value ? placeLabel(value) : ''} isInvalid={!value}
      onChange={(e) => { const o = options.find((x) => x.label === e.target.value); if (o) onChange({ className: o.className, section: o.section }); }}>
      {!value && <option value="">{t('Choose a class')}</option>}
      {options.filter((o) => o.className === usual).map(option)}
      <optgroup label={t('Other classes')}>{options.filter((o) => o.className !== usual).map(option)}</optgroup>
    </Form.Select>
  );
};

const OldClass: React.FC<{
  name: string;
  students: PlannedStudent[];
  choices: Choices;
  options: PlaceOption[];
  onChange: (changes: Choices) => void;
}> = ({ name, students, choices, options, onChange }) => {
  const { t } = useLang();
  const { money } = useSchool();
  const [open, setOpen] = useState(false);
  const count = (o: Outcome) => students.filter((s) => choices[s.studentId].outcome === o).length;
  const up = students.filter((s) => choices[s.studentId].outcome === 'UP');
  const targets = Array.from(new Set(up.map((s) => choices[s.studentId].to).filter(Boolean).map((p) => placeLabel(p!))));
  const dues = students.reduce((sum, s) => sum + s.dues, 0);
  const missing = students.some((s) => choices[s.studentId].outcome !== 'LEAVES' && !choices[s.studentId].to);
  const all = (choice: (s: PlannedStudent) => Choice) => onChange(Object.fromEntries(students.map((s) => [s.studentId, choice(s)])));

  return (
    <div className="border rounded mb-2">
      <button type="button" className="btn w-100 text-start d-flex flex-wrap align-items-center gap-2" aria-expanded={open} onClick={() => setOpen(!open)}>
        <i className={`bi bi-chevron-${open ? 'down' : 'right'}`}></i>
        <strong>{name}</strong>
        <span className="text-muted">{t('{count} students', { count: students.length })}</span>
        <span className="ms-auto d-flex flex-wrap gap-1">
          {missing && <Badge bg="danger">{t('Choose a class')}</Badge>}
          {count('UP') > 0 && <Badge bg="success">{t('{count} to {class}', { count: count('UP'), class: targets.join(', ') || '-' })}</Badge>}
          {count('STAYS') > 0 && <Badge bg="warning" text="dark">{t('{count} stay', { count: count('STAYS') })}</Badge>}
          {count('LEAVES') > 0 && <Badge bg="secondary">{t('{count} leave', { count: count('LEAVES') })}</Badge>}
          {dues > 0 && <Badge bg="light" text="danger">{t('Old dues')}: {money(dues)}</Badge>}
        </span>
      </button>
      {open && (
        <div className="border-top">
          <div className="d-flex flex-wrap gap-2 p-2">
            {OUTCOMES.filter(([o]) => o !== 'UP' || students.some((s) => s.next)).map(([o, label]) => (
              <Button key={o} size="sm" variant="outline-secondary" onClick={() => all((s) => proposed(s, o))}>{t('All')}: {t(label)}</Button>
            ))}
            <Button size="sm" variant="link" onClick={() => all((s) => proposed(s))}>{t('As suggested')}</Button>
          </div>
          <Table responsive className="mb-0 align-middle">
            <thead><tr><th>{t('Student')}</th><th>{t('Marks')}</th><th>{t('Old dues')}</th><th>{t('In the new year')}</th><th>{t('New class')}</th></tr></thead>
            <tbody>
              {students.map((s) => {
                const choice = choices[s.studentId];
                const usual = (choice.outcome === 'UP' ? s.next : s.same)?.className;
                return (
                  <tr key={s.studentId}>
                    <td style={{ minWidth: 140 }}>{s.name}<div className="small text-muted">{[s.rollNumber && `${t('Roll number')} ${s.rollNumber}`, s.admissionNumber].filter(Boolean).join(' • ')}</div></td>
                    <td className={s.passed === false ? 'text-danger' : ''}>
                      {formatPercent(s.percentage)}
                      {s.admittedForNewYear && <div className="small text-muted">{t('Admitted for the new year')}</div>}
                    </td>
                    <td className={s.dues > 0 ? 'text-danger' : 'text-muted'}>{s.dues > 0 ? money(s.dues) : '-'}</td>
                    <td>
                      <Form.Select size="sm" style={{ minWidth: 160 }} aria-label={`${t('In the new year')}: ${s.name}`} value={choice.outcome}
                        onChange={(e) => onChange({ [s.studentId]: proposed(s, e.target.value as Outcome) })}>
                        {OUTCOMES.map(([o, label]) => <option key={o} value={o}>{t(label)}</option>)}
                      </Form.Select>
                    </td>
                    <td>
                      {choice.outcome === 'LEAVES' ? '-' : (
                        <PlaceSelect label={`${t('New class')}: ${s.name}`} value={choice.to} usual={usual} options={options}
                          onChange={(to) => onChange({ [s.studentId]: { ...choice, to } })} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  );
};

const YearForm: React.FC<{ plan: YearPlan; onStarted: (run: YearRun) => void }> = ({ plan, onStarted }) => {
  const { t } = useLang();
  const { money } = useSchool();
  const [choices, setChoices] = useState<Choices>(() => Object.fromEntries(plan.students.map((s) => [s.studentId, proposed(s)])));
  const [fees, setFees] = useState<Record<string, { amount?: number; monthly: boolean }>>(() =>
    Object.fromEntries(plan.classes.map((c) => [c.label, { amount: c.fee ?? undefined, monthly: c.monthly }])));
  const [rollOrder, setRollOrder] = useState<RollOrder>('NAME');
  const [feesDue, setFeesDue] = useState(plan.feesDue || '');
  const [facilityFees, setFacilityFees] = useState(plan.facilities);
  const [asking, setAsking] = useState(false);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  const options = useMemo(() => placeOptions(plan.classes, plan.classNames), [plan]);
  const rows = useMemo(() => classRows(plan.classes, plan.students, choices, options), [plan, choices, options]);
  const groups = useMemo(() => {
    const byClass = new Map<string, PlannedStudent[]>(options.map((o) => [o.label, []]));
    plan.students.forEach((s) => byClass.set(s.oldClass, [...(byClass.get(s.oldClass) || []), s]));
    return Array.from(byClass).filter(([, list]) => list.length);
  }, [plan, options]);

  const list = Object.values(choices);
  const count = (o: Outcome) => list.filter((c) => c.outcome === o).length;
  const full = rows.filter((r) => r.full);
  const unplaced = list.filter((c) => c.outcome !== 'LEAVES' && !c.to).length;
  const feeOf = (label: string) => fees[label] || { monthly: false };
  const charged = rows.filter((r) => feeOf(r.label).amount).reduce((sum, r) => sum + r.coming, 0);
  const setFee = (label: string, part: Partial<{ amount?: number; monthly: boolean }>) => setFees({ ...fees, [label]: { ...feeOf(label), ...part } });

  const start = async () => {
    setBusy(true);
    setFailure('');
    try {
      onStarted(await schoolYearService.start({
        toYear: plan.toYear!,
        students: Object.entries(choices).map(([studentId, c]) => ({ studentId, outcome: c.outcome, ...(c.to || {}) })),
        rollOrder,
        fees: rows.map((r) => ({ className: r.className, section: r.section, ...feeOf(r.label) })),
        feesDue,
        facilityFees,
      }));
    } catch (e) {
      setFailure(errorText(e));
      setAsking(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Form onSubmit={(e) => { e.preventDefault(); setSure(false); setAsking(true); }}>
      {plan.unpublishedExams > 0 && (
        <Alert variant="warning">
          {t('{count} exams of {year} are not published yet, so their marks do not count here. Publish them first: afterwards the students are no longer in those classes.', { count: plan.unpublishedExams, year: plan.fromYear || '' })}{' '}
          <Alert.Link as={Link} to="/exams">{t('nav.exams')}</Alert.Link>
        </Alert>
      )}
      {plan.withoutClass > 0 && (
        <Alert variant="warning">
          {t('{count} students are in no class. They are not moved.', { count: plan.withoutClass })}{' '}
          <Alert.Link as={Link} to="/students">{t('nav.students')}</Alert.Link>
        </Alert>
      )}

      <Section title="1. Who goes to which class" actions={<span className="text-muted small">{t('Suggested by the marks of the year. Below {percent} is not passed; without marks a student goes up.', { percent: formatPercent(plan.passPercentage) })}</span>}>
        {groups.map(([name, students]) => (
          <OldClass key={name} name={name} students={students} choices={choices} options={options} onChange={(changes) => setChoices((c) => ({ ...c, ...changes }))} />
        ))}
        <p className="small text-muted mb-0 mt-3">{t('Old dues stay open as fees of the old year, also for those who leave. Who leaves can no longer sign in, but all records are kept.')}</p>
      </Section>

      <Section title="2. Roll numbers">
        <p className="mb-2">{t('Every class gets new roll numbers from 1.')}</p>
        {ORDERS.map(([order, label]) => (
          <Form.Check key={order} inline type="radio" name="rollOrder" id={`order-${order}`} label={t(label)} checked={rollOrder === order} onChange={() => setRollOrder(order)} />
        ))}
      </Section>

      <Section title="3. Classes and fees of the new year" hint="Each student gets the tuition fee of the new class. Leave it empty if you make the fees later.">
        <Table responsive className="align-middle">
          <thead><tr><th>{t('Class')}</th><th>{t('Students')}</th><th>{t('Tuition fee')}</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <td><strong>{r.label}</strong></td>
                <td className={r.full ? 'text-danger fw-bold' : ''}>{r.coming + r.students}{r.capacity ? ` / ${r.capacity}` : ''}</td>
                <td>
                  <Form.Control size="sm" type="number" min={0} step="0.01" style={{ minWidth: 110 }} aria-label={`${t('Tuition fee')} ${r.label}`} value={feeOf(r.label).amount ?? ''}
                    onChange={(e) => setFee(r.label, { amount: e.target.value === '' ? undefined : Number(e.target.value) })} />
                  {!!r.feePerTerm && <Form.Text className="text-muted">{t('So far {amount} per term. Enter the fee of a year or a month.', { amount: money(r.feePerTerm) })}</Form.Text>}
                </td>
                <td>
                  <Form.Select size="sm" style={{ minWidth: 120 }} aria-label={`${t('Tuition fee')} ${r.label}: ${t('Every month')}`} value={feeOf(r.label).monthly ? 'month' : 'year'} onChange={(e) => setFee(r.label, { monthly: e.target.value === 'month' })}>
                    <option value="year">{t('For the year')}</option>
                    <option value="month">{t('Every month')}</option>
                  </Form.Select>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Row className="g-3">
          <Col md={4}>
            <Form.Group controlId="feesDue">
              <Form.Label>{t('First day to pay')}</Form.Label>
              <Form.Control type="date" required value={feesDue} min={plan.firstDay && addDays(plan.firstDay, -28)} onChange={(e) => setFeesDue(e.target.value)} />
            </Form.Group>
          </Col>
          {plan.facilities && (
            <Col md={8} className="d-flex align-items-end">
              <Form.Check id="facilityFees" type="switch" label={t('Also make the hostel and transport fees of the new year')} checked={facilityFees} onChange={(e) => setFacilityFees(e.target.checked)} />
            </Col>
          )}
        </Row>
      </Section>

      {failure && <Alert variant="danger">{t(failure)}</Alert>}
      {full.length > 0 && (
        <Alert variant="danger">{t('More students than places: {classes}. Put some into another section, or raise the capacity of the class.', { classes: full.map((r) => r.label).join(', ') })}</Alert>
      )}
      {unplaced > 0 && <Alert variant="danger">{t('{count} students have no new class yet.', { count: unplaced })}</Alert>}
      <Button type="submit" size="lg" disabled={!!full.length || !!unplaced}>{t('Start the year {year}', { year: plan.toYear || '' })}</Button>

      <ConfirmDialog show={asking} title={t('Start the year {year}', { year: plan.toYear || '' })} confirm={t('Start')} variant="primary" busy={busy || !sure} onHide={() => !busy && setAsking(false)} onConfirm={start}>
        <ul>
          <li>{t('{count} students go to the next class', { count: count('UP') })}</li>
          <li>{t('{count} students stay in their class', { count: count('STAYS') })}</li>
          <li>{t('{count} students leave the school', { count: count('LEAVES') })}</li>
          <li>{t('{count} students get a tuition fee', { count: charged })}</li>
        </ul>
        <p>{t('The classes of {year} are closed. Their attendance, marks and fees are kept, but teachers then work in the new classes.', { year: plan.fromYear || '' })}</p>
        <Form.Check id="sure" label={t('Attendance and marks of {year} are finished', { year: plan.fromYear || '' })} checked={sure} onChange={(e) => setSure(e.target.checked)} />
      </ConfirmDialog>
    </Form>
  );
};

/** One page to start a new school year: who passed, the new classes, roll numbers and fees. */
export const NewSchoolYear: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { reload: reloadSchool } = useSchool();
  const [early, setEarly] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const { data, setData, loading, error, setError, reload } = useLoad(async () => {
    const last = await schoolYearService.last();
    // While it is being started, the students are between two years
    const between = last.state === 'STARTED';
    const [due, plan] = between ? [null, null] : await Promise.all([schoolYearService.due(), schoolYearService.plan()]);
    return { last, due, plan };
  }, [user?.schoolId]);
  const last = data?.last;
  const running = !!last?.running;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(async () => {
      try {
        const now = await schoolYearService.last();
        if (now.running) return;
        clearInterval(timer);
        reloadSchool();
        reload();
      } catch {
        // The next try may work
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [running, reload, reloadSchool]);

  const act = async (work: () => Promise<YearRun>, done?: string) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const run = await work();
      setEarly(false);
      if (run.running) setData({ last: run, due: null, plan: null });
      else {
        reloadSchool();
        await reload();
      }
      if (done) setMessage(done);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setUndoing(false);
    }
  };

  const undo = <Button size="sm" variant="outline-danger" disabled={busy} onClick={() => setUndoing(true)}>{t('Take it back')}</Button>;
  const plan = data?.plan;
  const due = !!data?.due?.due;

  return (
    <Page
      title={t('New school year')}
      subtitle={plan?.toYear && (due || early) ? t('From {from} to {to}, first day {date}', { from: plan.fromYear || '', to: plan.toYear, date: formatDate(plan.firstDay) }) : undefined}
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading && !data}
    >
      {running && (
        <Alert variant="info"><Spinner size="sm" className="me-2" />{t('The year {year} is being set up. This can take some minutes; you may leave this page.', { year: last?.toYear || '' })}</Alert>
      )}
      {!running && last?.state === 'STARTED' && (
        <Alert variant="danger">
          <p>{t('The start of the new school year is not finished.')} {last.error && t(last.error)}</p>
          <div className="d-flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => act(schoolYearService.goOn)}>{t('Go on')}</Button>{undo}</div>
        </Alert>
      )}
      {last?.state === 'DONE' && !due && !early && (
        <Alert variant="success">
          <h5 className="alert-heading">{t('The year {year} has been started', { year: last.toYear || '' })}</h5>
          <p>
            {t('{up} students went to the next class, {stay} stay in theirs and {left} left. {classes} classes and {fees} fees were made.',
              { up: last.up, stay: last.stay, left: last.left, classes: last.classesAdded, fees: last.fees })}
          </p>
          <p className="small">{t('Now check the class teachers and the timetable: they were taken over from last year. Something wrong? You can take it back until the new classes are used or a new fee is paid.')}</p>
          <div className="d-flex flex-wrap gap-2">
            <Link className="btn btn-sm btn-success" to="/classes">{t('nav.classes')}</Link>
            <Link className="btn btn-sm btn-outline-success" to="/timetable">{t('nav.timetable')}</Link>
            <Link className="btn btn-sm btn-outline-success" to="/fees">{t('nav.fees')}</Link>
            {undo}
          </div>
        </Alert>
      )}
      {plan && !plan.students.length && <Empty icon="bi-mortarboard">{t('There are no students in the classes yet')}</Empty>}
      {plan && plan.students.length > 0 && !due && !early && (
        <Section title="The next school year">
          <p>{t('The year {year} begins on {date}. The dashboard reminds you 30 days before.', { year: plan.toYear || '', date: formatDate(plan.firstDay) })}</p>
          <Button variant="outline-primary" onClick={() => setEarly(true)}>{t('Start it earlier')}</Button>
        </Section>
      )}
      {plan && plan.students.length > 0 && (due || early) && <YearForm key={plan.toYear} plan={plan} onStarted={(run) => act(async () => run)} />}
      <ConfirmDialog show={undoing} title={t('Take back the start of {year}?', { year: last?.toYear || '' })} confirm={t('Take it back')} busy={busy} onHide={() => setUndoing(false)}
        onConfirm={() => act(schoolYearService.undo, 'All students are in their old classes again, with their old roll numbers.')}>
        {t('Everyone goes back to the old class and roll number. The new classes and their fees are deleted.')}
      </ConfirmDialog>
    </Page>
  );
};
