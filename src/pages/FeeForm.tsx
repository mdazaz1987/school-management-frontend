import React, { useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { StudentPicker } from '../components/StudentPicker';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { feeService } from '../services/feeService';
import { Fee, FeeStudent } from '../types';
import { isMonthly } from '../utils/feePlan';
import { classLabel, formatMonth, readable } from '../utils/format';

const TYPES = ['TUITION', 'ADMISSION', 'EXAMINATION', 'TRANSPORT', 'LIBRARY', 'LABORATORY', 'SPORTS', 'HOSTEL', 'OTHER'];

const searchStudents = (query: string) => feeService.students({ query });

export const FeeForm: React.FC = () => {
  const { id } = useParams();
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { rules, money } = useSchool();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [form, setForm] = useState<Partial<Fee>>({ feeType: 'TUITION' });
  const [target, setTarget] = useState('student');
  const [student, setStudent] = useState<FeeStudent | null>(null);
  const [parts, setParts] = useState<number>();
  const [byMonth, setByMonth] = useState<boolean>();
  const [saving, setSaving] = useState('');
  const [saveError, setSaveError] = useState('');
  const { input, select } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));

  const { data, loading, error } = useLoad(async () => {
    const [classes, options, fee, payer] = await Promise.all([feeService.classes(), feeService.options(), id ? feeService.getById(id) : null, id ? feeService.payer(id) : null]);
    return { classes: classes.filter((c) => c.isActive), options, fee, student: payer?.student || null };
  }, [id, user?.schoolId]);

  useEffect(() => {
    if (!data) return;
    if (data.fee) {
      setForm({ ...data.fee, amount: data.fee.monthlyAmount ?? data.fee.amount, dueDate: data.fee.dueDate?.slice(0, 10) });
      setStudent(data.student);
    } else {
      setForm((f) => ({ academicYear: data.options.academicYear, ...f }));
    }
  }, [data]);

  // Several parts or months: the days come from the server and can be changed here
  const chosenClass = data?.classes.find((c) => c.id === (target === 'class' ? form.classId : student?.classId));
  const classMonthly = form.feeType === 'TUITION' && !!chosenClass?.fees && chosenClass.feesType === 'MONTHLY';
  const saved = data?.fee;
  const monthly = byMonth ?? (id ? !!saved?.monthlyAmount : classMonthly || isMonthly(rules, form.feeType));
  const savedDays = monthly === !!saved?.monthlyAmount ? saved?.instalmentDates : undefined;
  const plans = rules?.feePlans;
  const plan = plans?.find((p) => p.feeType === form.feeType) || plans?.find((p) => p.feeType === 'OTHER');
  const { dueDate, academicYear } = form;
  const [allDays, setAllDays] = useState<string[]>([]);
  const count = parts ?? (savedDays?.length || (monthly ? allDays.length : id ? 1 : plan?.instalments || 1));
  const days = allDays.slice(0, count);
  // On an existing fee the days stay until the number of parts is changed
  const keepsDays = !!savedDays?.length && (monthly || parts === undefined);
  const spread = (monthly || count > 1) && !keepsDays;
  const first = keepsDays ? savedDays![0].slice(0, 10) : dueDate;
  const wanted = monthly ? 0 : count; // the months are all fetched at once
  useEffect(() => {
    const kept = keepsDays ? savedDays!.map((d) => d.slice(0, 10)) : [];
    if (keepsDays && !monthly) setAllDays(kept);
    else if (first && (monthly || wanted > 1)) {
      let current = true;
      (monthly ? feeService.monthlyDates(first, academicYear) : feeService.instalmentDates(first, wanted, academicYear))
        .then((d) => { if (current) setAllDays([...kept, ...d.slice(kept.length)]); })
        .catch((e) => { if (current) setSaveError(errorText(e)); });
      return () => { current = false; };
    }
    return undefined;
  }, [keepsDays, savedDays, monthly, first, wanted, academicYear]);
  const samePrice = form.amount === saved?.monthlyAmount;
  /** Paid months keep their price; so do all others until the price is changed. */
  const monthPrice = (i: number) => (savedDays && saved?.monthAmounts && i < saved.monthAmounts.length && (samePrice || saved.instalments[i]?.paid > 0) ? saved.monthAmounts[i] : form.amount || 0);
  const gross = monthly ? days.reduce((sum, _, i) => sum + monthPrice(i), 0) : form.amount || 0;
  const total = gross - (form.discountAmount || 0);
  const partAmount = (i: number) => (monthly ? monthPrice(i) : i ? Math.floor(total / days.length) : total - Math.floor(total / days.length) * (days.length - 1));

  // The usual fee of the class is a suggestion for tuition only
  const suggestion = !id && form.feeType === 'TUITION' && !form.amount && monthly === classMonthly && chosenClass?.fees;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (target === 'student' && !student) {
      setSaveError(t('Choose a student first.'));
      return;
    }
    if (monthly && !days.length) {
      setSaveError(t('Choose the day of the first month.'));
      return;
    }
    setSaveError('');
    setSaving(t('Saving...'));
    const sent = monthly
      ? { ...form, monthlyAmount: form.amount, amount: gross, instalmentDates: days, feeItems: undefined }
      : { ...form, monthlyAmount: undefined, instalmentDates: count > 1 ? days : dueDate ? [dueDate] : undefined };
    try {
      if (id) {
        // The items no longer add up when the amount was changed
        await feeService.update(id, !monthly && form.amount === data?.fee?.amount ? sent : { ...sent, feeItems: undefined });
      } else if (target === 'student') {
        await feeService.create({ ...sent, studentId: student!.id, classId: student!.classId });
      } else {
        const students = await feeService.students({ classId: form.classId! });
        if (!students.length) throw new Error(t('There are no students in this class'));
        let done = 0;
        try {
          for (const s of students) {
            await feeService.create({ ...sent, studentId: s.id, classId: s.classId });
            done++;
            setSaving(`${done} / ${students.length}`);
          }
        } catch (err) {
          throw new Error(`${errorText(err)} ${t('{done} of {total} fees were created.', { done, total: students.length })}`);
        }
      }
      navigate('/fees', { replace: true });
    } catch (err) {
      setSaveError(errorText(err));
    } finally {
      setSaving('');
    }
  };

  const terms = (rules?.feeTerms || []).map((x) => ({ value: x, label: x }));
  return (
    <Page
      title={t(id ? 'Edit fee' : 'New fee')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      {data && (
        <Form onSubmit={save}>
          <Section title="For whom">
            {id ? <strong>{[student && `${student.firstName} ${student.lastName}`, student?.className].filter(Boolean).join(' • ')}</strong> : (
              <>
                <div className="mb-3">
                  <Form.Check inline type="radio" name="target" id="target-student" label={t('One student')} checked={target === 'student'} onChange={() => setTarget('student')} />
                  <Form.Check inline type="radio" name="target" id="target-class" label={t('Every student of a class')} checked={target === 'class'} onChange={() => setTarget('class')} />
                </div>
                {target === 'student'
                  ? <StudentPicker value={student} onChange={setStudent} search={searchStudents} />
                  : <Row>{select('classId', 'Class', data.classes.map((c) => ({ value: c.id, label: `${classLabel(c)} (${c.studentCount})` })), { required: true, empty: 'Choose a class' })}</Row>}
              </>
            )}
          </Section>
          <Section title="Fee">
            <Row>
              {select('feeType', 'Type', TYPES.map((x) => ({ value: x, label: readable(x) })), { md: 4 })}
              {input('feeDescription', 'Description', { md: 8 })}
              <Col md={4}>
                <Form.Group className="mb-3" controlId="charged">
                  <Form.Label>{t('Charged')}</Form.Label>
                  <Form.Select value={monthly ? 'month' : 'once'} onChange={(e) => { setByMonth(e.target.value === 'month'); setParts(undefined); }}>
                    <option value="once">{t('Once, or in parts')}</option>
                    <option value="month">{t('Every month')}</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              {input('amount', monthly ? 'Amount per month' : 'Amount', { md: 4, type: 'number', min: 0, step: 0.01, required: true, hint: data.fee?.feeItems?.length ? 'This fee has items. A new amount replaces them.' : undefined })}
              {office && input('discountAmount', 'Discount', { md: 4, type: 'number', min: 0, max: gross, step: 0.01 })}
              {office && input('discountReason', 'Remarks', { md: 4 })}
              {!keepsDays && input('dueDate', monthly ? 'First month due on' : count > 1 ? 'First part due on' : 'Due date', { md: 4, type: 'date', required: true })}
              <Col md={4}>
                <Form.Group className="mb-3" controlId="parts">
                  <Form.Label>{t(monthly ? 'Number of months' : 'Number of parts')}</Form.Label>
                  <Form.Control type="number" required min={1} max={monthly ? allDays.length || 12 : 12} value={count || ''} onChange={(e) => setParts(Math.min(12, Number(e.target.value)))} />
                  <Form.Text className="text-muted">{t(monthly ? 'To the end of the academic year, unless you change it.' : '1 means all of it is due at once.')}</Form.Text>
                </Form.Group>
              </Col>
              {terms.length ? select('term', 'Term', terms, { md: 4, empty: 'None' }) : input('term', 'Term', { md: 4 })}
              {input('academicYear', 'Academic year', { md: 4 })}
            </Row>
            {(monthly || count > 1) && days.length > 0 && (
              <Row className="g-2 mb-3">
                {days.map((day, i) => (
                  <Col key={i} xs={6} md={3}>
                    <Form.Label className="small mb-1" htmlFor={`part-${i}`}>{monthly ? formatMonth(day) : t('Part {number}', { number: i + 1 })}: {money(partAmount(i))}</Form.Label>
                    <Form.Control id={`part-${i}`} type="date" required value={day} disabled={spread && i === 0} onChange={(e) => setAllDays(allDays.map((d, n) => (n === i ? e.target.value : d)))} />
                  </Col>
                ))}
                {!!plan?.fullPaymentDiscount && !id && <Col xs={12} className="small text-muted">{t('Paid all at once by the first day: {percent}% less', { percent: plan.fullPaymentDiscount })}</Col>}
              </Row>
            )}
            {data.fee && !data.fee.paidAmount && (
              <Form.Check
                type="switch" id="waived" className="mb-3" label={t('Waived: nothing has to be paid')} checked={form.status === 'WAIVED'}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.checked ? 'WAIVED' : 'PENDING' }))}
              />
            )}
            {suggestion && (
              <Button variant="link" className="p-0 mb-2" onClick={() => setForm((f) => ({ ...f, amount: suggestion }))}>
                {t('Use the fee of the class: {amount}', { amount: money(suggestion) })}
              </Button>
            )}
            <Col><strong>{t('Total')}: {money(total)}</strong></Col>
          </Section>
          <div className="d-flex gap-2 mb-4">
            <Button type="submit" disabled={!!saving}>{saving || t('Save')}</Button>
            <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Cancel')}</Button>
          </div>
        </Form>
      )}
    </Page>
  );
};
