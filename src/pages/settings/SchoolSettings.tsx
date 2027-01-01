import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Col, Form, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { CheckList, Section, useFields } from '../../components/Fields';
import { LoginLink } from '../../components/LoginLink';
import { Loading } from '../../components/Page';
import { DAYS } from '../../components/TimetableGrid';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LangContext';
import { useSchool } from '../../contexts/SchoolContext';
import { useLoad } from '../../hooks/useLoad';
import { resolveUrl } from '../../services/api';
import { schoolService } from '../../services/schoolService';
import { CertificateTemplate, FeePlan, LateFine, School, SchoolConfiguration, SchoolRules } from '../../types';
import { isMonthly } from '../../utils/feePlan';
import { isOn } from '../../utils/features';
import { dateText, formatDate, readable, shortTime } from '../../utils/format';
import { schoolDay } from '../../utils/schoolDay';
import { AdmissionSettings } from './AdmissionSettings';
import { FeatureSettings } from './FeatureSettings';
import { LateFineSettings } from './LateFineSettings';
import { LoginSettings } from './LoginSettings';
import { ProvidentFundSettings } from './ProvidentFundSettings';
import { SaveBar } from './SaveBar';
import { useSaver } from './useSaver';

const PAYMENT_METHODS = ['CASH', 'CARD', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE'];
const months = () => Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: dateText(new Date(2000, i, 1), { month: 'long' }),
}));
/** The same as in OfficeRequestService of the backend. */
const CERTIFICATE_WORDS = ['name', 'class', 'rollNumber', 'admissionNumber', 'admissionDate', 'dateOfBirth', 'father', 'mother', 'academicYear', 'school', 'date', 'reason'];
const MARKED_BY = [
  { value: 'FIRST_PERIOD_TEACHER', label: 'The teacher of the first lesson' },
  { value: 'CLASS_TEACHER', label: 'The class teacher' },
  { value: 'ANY_CLASS_TEACHER', label: 'Any teacher of the class' },
];
const SALARY_DAYS = [
  { value: 'WORKING_DAYS', label: 'The salary divided by the working days of the month' },
  { value: 'CALENDAR_DAYS', label: 'The salary divided by all days of the month' },
];
const codes = (kind: 'currency' | 'timeZone'): string[] => {
  try {
    return (Intl as any).supportedValuesOf(kind);
  } catch {
    return []; // an old browser: the code is typed by hand
  }
};

const lines = (text: string) => text.split('\n').map((x) => x.trim()).filter(Boolean);

interface PartProps {
  school: School;
  rules: SchoolRules;
  save: (part: Partial<School>) => Promise<void>;
}
type ConfigForm = SchoolConfiguration & Record<string, any>;

/** What is set, and the default the server uses for what is not. */
function useConfig({ school, rules }: PartProps, extra: Record<string, any> = {}) {
  const [form, setForm] = useState<ConfigForm>(() => {
    const set = Object.fromEntries(Object.entries(school.configuration || {}).filter(([, v]) => v !== null && v !== undefined && v !== ''));
    return { ...rules, ...set, ...extra } as ConfigForm;
  });
  const change = (part: Partial<ConfigForm>) => setForm((f) => ({ ...f, ...part }));
  return { form, change, ...useFields(form, change) };
}

const Profile: React.FC<PartProps> = ({ school, save }) => {
  const { t } = useLang();
  const saver = useSaver();
  const [form, setForm] = useState({
    name: school.name || '', loginCode: school.loginCode || '', logo: school.logo || '', ...school.contactInfo, ...school.address, primaryColor: school.branding?.primaryColor || '#0d6efd',
    secondaryColor: school.branding?.secondaryColor || '#c08a2b', affiliation: school.configuration?.affiliation || '', motto: school.configuration?.motto || '',
  });
  const { input } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  const logo = (file?: File) => file && saver.run(async () => {
    const { url } = await schoolService.uploadLogo(school.id, file);
    setForm((f) => ({ ...f, logo: url }));
    await save({ logo: url });
  });
  return (
    <Form onSubmit={(e) => {
      e.preventDefault();
      const { name, loginCode, phone, email, website, street, city, state, zipCode, country, primaryColor, secondaryColor, affiliation, motto } = form;
      saver.run(() => save({
        name,
        loginCode,
        contactInfo: { ...school.contactInfo, phone, email, website },
        address: { street, city, state, zipCode, country },
        branding: { ...school.branding, primaryColor, secondaryColor },
        configuration: { affiliation, motto },
      }));
    }}>
      <Section title="School profile" hint="Shown on the login page, on receipts and to parents.">
        <Row>
          {input('name', 'School name', { md: 12, required: true })}
          <Col md={6}>
            <Form.Group className="mb-3" controlId="logo">
              <Form.Label>{t('Logo')}</Form.Label>
              <div className="d-flex align-items-center gap-3">
                {form.logo && <img src={resolveUrl(form.logo)} alt="" style={{ height: 56, maxWidth: 160, objectFit: 'contain' }} />}
                <Form.Control type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={(e) => logo((e.target as HTMLInputElement).files?.[0])} />
              </div>
            </Form.Group>
          </Col>
          {input('primaryColor', 'School colour', { md: 3, type: 'color' })}
          {input('secondaryColor', 'Second colour', { md: 3, type: 'color', hint: 'For the lines on the ID card.' })}
          {input('affiliation', 'Affiliation', { md: 6, maxLength: 60, placeholder: 'Affiliated to CBSE, New Delhi', hint: 'Shown on ID cards.' })}
          {input('motto', 'Motto', { md: 6, maxLength: 40, hint: 'Shown on ID cards.' })}
          {input('loginCode', 'Login address', { md: 6, maxLength: 40, placeholder: 'green-valley', hint: 'Small letters a to z, numbers and hyphens. A link shared before stops showing the school when this changes.' })}
          <Col md={6} className="mb-3">
            <div className="form-label">{t('Login page of the school')}</div>
            <LoginLink school={school} />
          </Col>
          {input('phone', 'Phone', { md: 4, type: 'tel' })}
          {input('email', 'Email', { md: 4, type: 'email' })}
          {input('website', 'Website', { md: 4 })}
          {input('street', 'Street', { md: 12 })}
          {input('city', 'City', { md: 3 })}
          {input('state', 'State', { md: 3 })}
          {input('zipCode', 'Postal code', { md: 3 })}
          {input('country', 'Country', { md: 3 })}
        </Row>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};

const Academic: React.FC<PartProps> = (props) => {
  const { t } = useLang();
  const { rules, school } = props;
  const saver = useSaver();
  const { form, change, input, select } = useConfig(props, {
    classes: (rules.classNames || []).join('\n'),
    academicYear: school.configuration?.academicYear || '', academicYearStartMonth: String(school.configuration?.academicYearStartMonth || rules.academicYearStartMonth),
  });
  const [bands, setBands] = useState((form.gradeScale || []).map((b) => ({ grade: b.grade, min: String(b.minPercentage) })));
  // The lowest grade above the failing one, which starts at 0
  const lowest = bands.filter((b) => Number(b.min) > 0).sort((a, b) => Number(a.min) - Number(b.min))[0];
  const band = (i: number, part: Partial<{ grade: string; min: string }>) => setBands((all) => all.map((b, n) => (n === i ? { ...b, ...part } : b)));
  return (
    <Form onSubmit={(e) => {
      e.preventDefault();
      saver.run(() => props.save({ configuration: {
        classNames: lines(form.classes),
        academicYear: form.academicYear, academicYearStartMonth: Number(form.academicYearStartMonth), passPercentage: form.passPercentage,
        lateSubmissionGraceDays: form.lateSubmissionGraceDays, gradeScale: bands.map((b) => ({ grade: b.grade.trim(), minPercentage: Number(b.min) })),
      } }));
    }}>
      <Section title="Academic year">
        <Row>
          {select('academicYearStartMonth', 'Starts in', months(), { md: 6 })}
          {input('academicYear', 'Current academic year', { placeholder: rules.academicYear, hint: 'Leave empty to follow the calendar.' })}
        </Row>
      </Section>
      <Section title="Classes" hint="The section is entered with each class. The app makes the name from both, such as LKG-A.">
        <Row>{input('classes', 'Classes of the school, in order', { md: 6, rows: 8, required: true, hint: 'One per line, without the section, for example LKG or 1' })}</Row>
      </Section>
      <Section title="Marks and grades" hint="The lowest grade starts at 0%.">
        <Row>
          {input('passPercentage', 'Marks needed to pass (%)', { md: 6, type: 'number', min: 0, max: 100, step: 'any', required: true })}
          {input('lateSubmissionGraceDays', 'Days an assignment may be late', { md: 6, type: 'number', min: 0, required: true })}
        </Row>
        {bands.map((b, i) => (
          <Row key={i} className="g-2 mb-2">
            <Col xs={5} md={3}><Form.Control required aria-label={t('Grade')} placeholder={t('Grade')} value={b.grade} onChange={(e) => band(i, { grade: e.target.value })} /></Col>
            <Col xs={5} md={3}><Form.Control required type="number" min={0} max={100} step="any" aria-label={t('From %')} placeholder={t('From %')} value={b.min} onChange={(e) => band(i, { min: e.target.value })} /></Col>
            <Col xs={2}><Button variant="outline-danger" aria-label={t('Remove')} title={t('Remove')} onClick={() => setBands((all) => all.filter((_, n) => n !== i))}><i className="bi bi-trash"></i></Button></Col>
          </Row>
        ))}
        {lowest && !!lowest.min && Number(lowest.min) !== Number(form.passPercentage) && (
          <Alert variant="warning" className="py-2">
            {t('A student passes from {pass}%, but the grade {grade} starts at {min}%. Results in between show a grade that does not fit "Pass" or "Fail". Use the same number for both.', { pass: Number(form.passPercentage), grade: lowest.grade, min: Number(lowest.min) })}
          </Alert>
        )}
        <Button size="sm" variant="outline-primary" onClick={() => { setBands((all) => [...all, { grade: '', min: '' }]); change({}); }}>{t('Add a grade')}</Button>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};

const Days: React.FC<PartProps> = (props) => {
  const { t } = useLang();
  const saver = useSaver();
  const own = props.school.configuration;
  const { form, change, input, select, check } = useConfig(props, {
    // The rules also hold the holidays of the calendar; only those typed here belong here
    holidays: own?.holidays || [],
    halfDayPercent: Math.round((own?.halfDayValue ?? props.rules.halfDayValue) * 100),
    ...Object.fromEntries(['workingStartTime', 'workingEndTime', 'defaultBreakStartTime', 'defaultBreakEndTime'].map((k) => [k, shortTime((own as any)?.[k])])),
  });
  const plan = schoolDay(form, Number(form.lessonMinutes));
  const zones = codes('timeZone');
  return (
    <Form onSubmit={(e) => {
      e.preventDefault();
      const { timezone, weekendDays, holidays, workingStartTime, workingEndTime, defaultBreakStartTime, defaultBreakEndTime, lessonMinutes, maxDailyMinutes, attendanceMarkedBy, minAttendancePercentage, lateCountsAsPresent } = form;
      saver.run(() => props.save({ configuration: {
        timezone, weekendDays, holidays, workingStartTime, workingEndTime, defaultBreakStartTime, defaultBreakEndTime, lessonMinutes, maxDailyMinutes,
        attendanceMarkedBy, minAttendancePercentage, lateCountsAsPresent, halfDayValue: form.halfDayPercent / 100,
      } }));
    }}>
      <Section title="School days">
        <Row>
          <Col md={6}><CheckList id="weekend" label="Weekly off" options={DAYS.map((d) => ({ value: d, label: t(readable(d)) }))} selected={form.weekendDays} onChange={(weekendDays) => change({ weekendDays })} /></Col>
          <Col md={6}>
            <Row>
              {input('workingStartTime', 'School starts at', { type: 'time' })}
              {input('workingEndTime', 'School ends at', { type: 'time' })}
              {input('defaultBreakStartTime', 'Break starts at', { type: 'time' })}
              {input('defaultBreakEndTime', 'Break ends at', { type: 'time' })}
              {input('lessonMinutes', 'Minutes per lesson', { type: 'number', min: 10, max: 240, required: true })}
              {input('maxDailyMinutes', 'Most lesson minutes in a day', { type: 'number', min: 60, max: 1440, required: true })}
              {input('timezone', 'Time zone', { required: true, list: 'zones' })}
              <datalist id="zones">{zones.map((z) => <option key={z} value={z} />)}</datalist>
            </Row>
          </Col>
        </Row>
        {plan.length > 0 && (
          <div className="mb-3">
            <div className="mb-1">{t('{count} lessons a day. A new timetable begins with them.', { count: plan.filter((p) => !p.isBreak).length })}</div>
            {plan.map((p) => <Badge key={p.startTime} bg={p.isBreak ? 'secondary' : 'primary'} className="me-1 mb-1 fw-normal">{p.isBreak && `${t('Break')} `}{p.startTime}-{p.endTime}</Badge>)}
          </div>
        )}
        <p className="mb-1">{t('Holidays')}: <Link to="/admin/calendar">{t('Enter them in the calendar')}</Link></p>
        {form.holidays?.map((day) => (
          <Badge key={day} bg="secondary" className="me-2">
            {formatDate(day)}
            <button type="button" className="btn-close btn-close-white ms-2" style={{ fontSize: '0.6em' }} aria-label={`${t('Remove')} ${formatDate(day)}`} onClick={() => change({ holidays: form.holidays?.filter((d) => d !== day) })}></button>
          </Badge>
        ))}
      </Section>
      <Section title="Attendance">
        <Row>
          {select('attendanceMarkedBy', 'Who takes attendance', MARKED_BY)}
          {input('minAttendancePercentage', 'Attendance needed (%)', { md: 3, type: 'number', min: 0, max: 100, required: true, hint: 'Below this a student is shown as low.' })}
          {input('halfDayPercent', 'A half day counts as (%)', { md: 3, type: 'number', min: 0, max: 100, required: true })}
          {check('lateCountsAsPresent', 'Late counts as present')}
        </Row>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};

const PLAN_LABELS: Record<string, string> = { TUITION: 'Tuition', ADMISSION: 'Admission', HOSTEL: 'Hostel', TRANSPORT: 'Transport', OTHER: 'All other fees' };

/** What schools charge by the month; every other fee can still be made monthly when it is added. */
const MONTHLY_KINDS = ['TUITION', 'HOSTEL', 'TRANSPORT'];
const hasParts = (p: FeePlan) => p.monthly || p.instalments > 1;

const Fees: React.FC<PartProps> = (props) => {
  const { t } = useLang();
  const [plans, setPlans] = useState(props.rules.feePlans);
  const plan = (feeType: string, part: Partial<FeePlan>) => setPlans((all) => all.map((p) => (p.feeType === feeType ? { ...p, ...part } : p)));
  const shownPlans = plans.filter((p) => (p.feeType !== 'HOSTEL' || props.rules.hostelEnabled) && (p.feeType !== 'TRANSPORT' || props.rules.transportEnabled));
  const saver = useSaver();
  const own = props.school.configuration;
  const { form, change, input } = useConfig(props, {
    terms: (own?.feeTerms || []).join('\n'),
    gstPercent: own?.gstRate ? Math.round(own.gstRate * 10000) / 100 : 0,
    paymentInstructions: own?.paymentInstructions || '',
    receiptNote: props.rules.receiptNote || '',
    gstin: own?.gstin || '',
  });
  const [lateFine, setLateFine] = useState<LateFine>(props.rules.lateFine || { enabled: false, per: 'DAY' });
  const [other, setOther] = useState('');
  const [items, setItems] = useState((form.admissionFeeItems || []).map((i) => ({ itemName: i.itemName, itemAmount: String(i.itemAmount ?? '') })));
  const item = (i: number, part: Partial<{ itemName: string; itemAmount: string }>) => setItems((all) => all.map((x, n) => (n === i ? { ...x, ...part } : x)));
  const methods = Array.from(new Set([...PAYMENT_METHODS, ...(form.paymentMethods || [])]));
  const addOther = () => {
    const code = other.trim().toUpperCase().replace(/\s+/g, '_');
    if (code) change({ paymentMethods: Array.from(new Set([...(form.paymentMethods || []), code])) });
    setOther('');
  };
  return (
    <Form onSubmit={(e) => {
      e.preventDefault();
      saver.run(() => props.save({ configuration: {
        currency: form.currency?.toUpperCase(), paymentInstructions: form.paymentInstructions, receiptNote: form.receiptNote, paymentMethods: form.paymentMethods, gstin: form.gstin,
        gstRate: (form.gstPercent || 0) / 100,
        feeTerms: lines(form.terms),
        lateFine: { ...lateFine, graceDays: lateFine.graceDays || 0, maximum: lateFine.per === 'ONCE' ? null : lateFine.maximum || null },
        feePlans: plans.map((p) => ({ ...p, instalments: p.instalments || 1, fullPaymentDiscount: p.fullPaymentDiscount || 0 })),
        admissionFeeItems: items.map((x) => ({ itemName: x.itemName.trim(), itemAmount: Number(x.itemAmount) })),
      } }));
    }}>
      <Section title="Fees and payment">
        <Row>
          {input('currency', 'Currency', { md: 4, required: true, pattern: '[A-Za-z]{3}', list: 'currencies', hint: 'Three letters, for example INR' })}
          <datalist id="currencies">{codes('currency').map((c) => <option key={c} value={c} />)}</datalist>
          {input('gstin', 'Tax number', { md: 4 })}
          {input('gstPercent', 'Tax included in fees (%)', { md: 4, type: 'number', min: 0, max: 100, step: 'any', hint: '0 shows no tax on the receipt.' })}
          <Col md={6}>
            <CheckList id="method" label="Payment methods" options={methods.map((m) => ({ value: m, label: t(readable(m)) }))} selected={form.paymentMethods} onChange={(paymentMethods) => change({ paymentMethods })} />
            <div className="d-flex gap-2 mb-3">
              <Form.Control size="sm" aria-label={t('Another method')} placeholder={t('Another method')} value={other} onChange={(e) => setOther(e.target.value)} />
              <Button size="sm" variant="outline-primary" onClick={addOther}>{t('Add')}</Button>
            </div>
          </Col>
          {input('terms', 'Fee terms', { rows: 5, hint: 'One per line, for example Term 1 or April' })}
          {input('paymentInstructions', 'How to pay', { md: 12, rows: 3, hint: 'Shown to parents with their open fees, for example the bank account or the office hours.' })}
          {input('receiptNote', 'Note on the receipt', { md: 12, rows: 3, maxLength: 400 })}
        </Row>
      </Section>
      <Section title="Instalments and discount" hint="Used for new fees. The parts are spread evenly over the academic year.">
        <Table responsive className="align-middle mb-2" style={{ maxWidth: 760 }}>
          <thead><tr><th>{t('Fee')}</th><th>{t('Charged')}</th><th>{t('Number of parts')}</th><th>{t('Discount for paying all at once (%)')}</th></tr></thead>
          <tbody>
            {shownPlans.map((p) => {
              const label = t(PLAN_LABELS[p.feeType] || p.feeType);
              return (
                <tr key={p.feeType}>
                  <td>{label}</td>
                  <td>
                    {MONTHLY_KINDS.includes(p.feeType) ? (
                      <Form.Select style={{ minWidth: 140 }} aria-label={`${label}: ${t('Charged')}`} value={p.monthly ? 'month' : 'year'} onChange={(e) => plan(p.feeType, { monthly: e.target.value === 'month' })}>
                        <option value="year">{t('For the year')}</option>
                        <option value="month">{t('Every month')}</option>
                      </Form.Select>
                    ) : t('Once')}
                  </td>
                  <td>{p.monthly ? <span className="text-muted">{t('One for each month')}</span> : <Form.Control required type="number" min={1} max={12} aria-label={`${label}: ${t('Number of parts')}`} value={p.instalments || ''} onChange={(e) => plan(p.feeType, { instalments: Number(e.target.value) })} />}</td>
                  <td><Form.Control type="number" min={0} max={100} step="any" disabled={!hasParts(p)} aria-label={`${label}: ${t('Discount for paying all at once (%)')}`} value={!hasParts(p) ? '' : p.fullPaymentDiscount || ''} placeholder="0" onChange={(e) => plan(p.feeType, { fullPaymentDiscount: Number(e.target.value) })} /></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        {shownPlans.filter((p) => ['HOSTEL', 'TRANSPORT'].includes(p.feeType) && !!p.monthly !== isMonthly(props.rules, p.feeType)).map((p) => (
          <Alert key={p.feeType} variant="warning" className="py-2">
            {t(p.monthly ? 'The amounts on the {page} page will count for a month. Check them after you save.' : 'The amounts on the {page} page will count for a year. Check them after you save.', { page: t(PLAN_LABELS[p.feeType]) })}
          </Alert>
        ))}
        <p className="small text-muted mb-0">{t('The discount is given when a fee with several parts is paid at once by the day its first part is due. The app takes it off by itself.')}</p>
      </Section>
      <LateFineSettings value={lateFine} onChange={setLateFine} />
      <Section title="Admission fee" hint="These items are suggested when a new student is entered.">
        {items.map((x, i) => (
          <Row key={i} className="g-2 mb-2">
            <Col xs={6}><Form.Control required aria-label={t('Item')} placeholder={t('Item')} value={x.itemName} onChange={(e) => item(i, { itemName: e.target.value })} /></Col>
            <Col xs={4}><Form.Control required type="number" min={0} step="0.01" aria-label={t('Amount')} placeholder={t('Amount')} value={x.itemAmount} onChange={(e) => item(i, { itemAmount: e.target.value })} /></Col>
            <Col xs={2}><Button variant="outline-danger" aria-label={t('Remove')} title={t('Remove')} onClick={() => setItems((all) => all.filter((_, n) => n !== i))}><i className="bi bi-trash"></i></Button></Col>
          </Row>
        ))}
        <Button size="sm" variant="outline-primary" onClick={() => setItems((all) => [...all, { itemName: '', itemAmount: '' }])}>{t('Add an item')}</Button>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};

const Office: React.FC<PartProps> = (props) => {
  const { t } = useLang();
  const saver = useSaver();
  const own = props.school.configuration;
  const [providentFund, setProvidentFund] = useState(props.rules.providentFund);
  const { form, change, input, select } = useConfig(props, {
    designationLines: (props.rules.designations || []).join('\n'),
    principalName: own?.principalName || '',
    principalSignatureUrl: own?.principalSignatureUrl || '',
    privilegePerYear: own?.teacherLeavePolicy?.privilegePerYear ?? props.rules.privilegeLeavePerYear,
    sickPerYear: own?.teacherLeavePolicy?.sickPerYear ?? props.rules.sickLeavePerYear,
  });
  const signature = (file?: File) => file && saver.run(async () => {
    const { url } = await schoolService.uploadPrincipalSignature(props.school.id, file);
    change({ principalSignatureUrl: url });
    await props.save({ configuration: { principalSignatureUrl: url } });
  });
  return (
    <Form onSubmit={(e) => {
      e.preventDefault();
      const { studentIdFormat, employeeIdFormat, receiptNumberFormat, principalName, privilegePerYear, sickPerYear, salaryDays } = form;
      saver.run(() => props.save({ configuration: { studentIdFormat, employeeIdFormat, receiptNumberFormat, principalName, salaryDays, providentFund, designations: lines(form.designationLines), teacherLeavePolicy: { privilegePerYear, sickPerYear } } }));
    }}>
      <Section title="Numbers" hint="{YYYY} is the year, {YY} its last two digits, {MM} the month, {SEQ} the next number and {SEQ:6} the same with six digits.">
        <Row>
          {input('studentIdFormat', 'Admission number', { md: 4, required: true })}
          {input('employeeIdFormat', 'Employee number', { md: 4, required: true })}
          {input('receiptNumberFormat', 'Receipt number', { md: 4, required: true })}
        </Row>
      </Section>
      <Section title="Principal" hint="Shown on ID cards and certificates.">
        <Row>
          {input('principalName', 'Name')}
          <Col md={6}>
            <Form.Group className="mb-3" controlId="signature">
              <Form.Label>{t('Signature')}</Form.Label>
              <div className="d-flex align-items-center gap-3">
                {form.principalSignatureUrl && <img src={resolveUrl(form.principalSignatureUrl)} alt="" style={{ height: 48, maxWidth: 160, objectFit: 'contain' }} />}
                <Form.Control type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={(e) => signature((e.target as HTMLInputElement).files?.[0])} />
              </div>
            </Form.Group>
          </Col>
        </Row>
      </Section>
      <Section title="Designations of teachers" hint="The choices in the form of a teacher. Teachers who are already entered keep theirs.">
        <Row>{input('designationLines', 'Designations, in order', { md: 6, rows: 8, hint: 'One per line. Leave it empty to get the usual list back.' })}</Row>
      </Section>
      <Section title="Leave of teachers per year">
        <Row>
          {input('privilegePerYear', 'Days of paid leave', { type: 'number', min: 0, max: 366, required: true })}
          {input('sickPerYear', 'Days of sick leave', { type: 'number', min: 0, max: 366, required: true })}
        </Row>
      </Section>
      {isOn(props.rules, 'payroll') && (
        <Section title="Salaries of teachers">
          <Row>{select('salaryDays', 'A day without pay costs', SALARY_DAYS, { hint: 'With all days of the month, weekends and holidays inside a leave are not paid either.' })}</Row>
        </Section>
      )}
      {isOn(props.rules, 'payroll') && providentFund && <ProvidentFundSettings value={providentFund} onChange={setProvidentFund} />}
      <p><Link to="/admin/custom-fields">{t('Own fields')}</Link>: {t('Extra questions in the forms for students and teachers.')}</p>
      <SaveBar saver={saver} />
    </Form>
  );
};

const Documents: React.FC<PartProps> = (props) => {
  const { t } = useLang();
  const saver = useSaver();
  const { form, change, input } = useConfig(props, { idCardInstructions: props.rules.idCardInstructions || '' });
  const templates = form.certificateTemplates || [];
  const template = (i: number, part: Partial<CertificateTemplate>) => change({ certificateTemplates: templates.map((x, n) => (n === i ? { ...x, ...part } : x)) });
  return (
    <Form onSubmit={(e) => {
      e.preventDefault();
      const { idCardNote, idCardInstructions, hallTicketInstructions, gatePassNumberFormat, certificateNumberFormat, certificateTemplates } = form;
      saver.run(() => props.save({ configuration: { idCardNote, idCardInstructions, hallTicketInstructions, gatePassNumberFormat, certificateNumberFormat, certificateTemplates } }));
    }}>
      <Section title="ID card and hall ticket">
        <Row>
          {input('idCardNote', 'Text at the foot of the ID card', { md: 12, maxLength: 120, hint: 'For example where to return a lost card. Empty: that the card belongs to the school.' })}
          {input('idCardInstructions', 'Instructions on the back of the ID card', { md: 12, rows: 4, maxLength: 260, hint: 'One per line.' })}
          {input('hallTicketInstructions', 'Instructions on the hall ticket', { md: 12, rows: 4 })}
        </Row>
      </Section>
      <Section title="Gate passes and certificates" hint="{YYYY} is the year, {YY} its last two digits, {MM} the month, {SEQ} the next number and {SEQ:6} the same with six digits.">
        <Row>
          {input('gatePassNumberFormat', 'Number of a gate pass', { required: true })}
          {input('certificateNumberFormat', 'Number of a certificate', { required: true })}
        </Row>
        <p className="small text-muted">{t('Words the app fills in')}: {CERTIFICATE_WORDS.map((w) => `{${w}}`).join(' ')}</p>
        {templates.map((x, i) => (
          <div key={i} className="border rounded p-3 mb-3">
            <div className="d-flex gap-2 mb-2">
              <Form.Control required aria-label={t('Certificate')} placeholder={t('Certificate')} value={x.name} onChange={(e) => template(i, { name: e.target.value })} />
              <Button variant="outline-danger" aria-label={t('Remove')} title={t('Remove')} onClick={() => change({ certificateTemplates: templates.filter((_, n) => n !== i) })}><i className="bi bi-trash"></i></Button>
            </div>
            <Form.Control as="textarea" rows={4} required aria-label={t('Text of the certificate')} placeholder={t('Text of the certificate')} value={x.text} onChange={(e) => template(i, { text: e.target.value })} />
            <Form.Check className="mt-2" id={`leaving-${i}`} checked={x.leaving} onChange={(e) => template(i, { leaving: e.target.checked })} label={t('Given when a student leaves the school')} />
            <Form.Check className="mt-1" id={`office-only-${i}`} checked={!!x.officeOnly} onChange={(e) => template(i, { officeOnly: e.target.checked })} label={t('Only the office prints it; the family collects it there')} />
          </div>
        ))}
        <Button size="sm" variant="outline-primary" onClick={() => change({ certificateTemplates: [...templates, { name: '', text: '', leaving: false }] })}>{t('Add a certificate')}</Button>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};

const PARTS = { school: Profile, academic: Academic, days: Days, fees: Fees, office: Office, documents: Documents, features: FeatureSettings, admission: AdmissionSettings, logins: LoginSettings };
export type SchoolPart = keyof typeof PARTS;

/** Loads the school for one of its settings forms. */
export const SchoolSettings: React.FC<{ part: SchoolPart }> = ({ part }) => {
  const { user } = useAuth();
  const { rules, reload } = useSchool();
  const id = user?.schoolId || '';
  const [school, setSchool] = useState<School | null>(null);
  const { data, error } = useLoad(() => schoolService.getById(id), [id]);
  useEffect(() => setSchool(data || null), [data]);
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!school || !rules) return <Loading />;
  const Part = PARTS[part];
  return (
    <Part
      school={school}
      rules={rules}
      save={async (changes) => {
        setSchool(await schoolService.updateConfiguration(id, changes));
        await reload();
      }}
    />
  );
};
