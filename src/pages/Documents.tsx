import React, { useState } from 'react';
import { Alert, Button, Form, Nav } from 'react-bootstrap';
import { ChildPage } from '../components/ChildPage';
import { useClassPicker } from '../components/ClassPicker';
import { HallTicket, upcomingGroups } from '../components/HallTicket';
import { IdCard } from '../components/IdCard';
import { OwnPage } from '../components/OwnPage';
import { Empty, Loading, Page } from '../components/Page';
import { ReportCardSheet } from '../components/ReportCardSheet';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { examService } from '../services/examService';
import { ReportCard, reportCardService } from '../services/reportCardService';
import { studentService } from '../services/studentService';
import { Student } from '../types';
import { isOn } from '../utils/features';
import { fullName } from '../utils/format';
import { FamilyRequests } from './Requests';

type Kind = 'report' | 'ticket' | 'card' | 'certificate';
const KINDS: { key: Kind; label: string }[] = [
  { key: 'report', label: 'Report card' },
  { key: 'ticket', label: 'Hall ticket' },
  { key: 'card', label: 'ID card' },
  { key: 'certificate', label: 'Certificates' },
];

const Kinds: React.FC<{ kinds: Kind[]; kind: Kind; onChange: (kind: Kind) => void }> = ({ kinds, kind, onChange }) => {
  const { t } = useLang();
  return (
    <Nav variant="tabs" className="mb-3 d-print-none" activeKey={kind} onSelect={(k) => onChange(k as Kind)}>
      {KINDS.filter((k) => kinds.includes(k.key)).map((k) => <Nav.Item key={k.key}><Nav.Link eventKey={k.key}>{t(k.label)}</Nav.Link></Nav.Item>)}
    </Nav>
  );
};

const Bar: React.FC<{ children?: React.ReactNode; disabled?: boolean }> = ({ children, disabled }) => {
  const { t } = useLang();
  return (
    <div className="d-flex flex-wrap gap-2 mb-3 d-print-none">
      {children}
      <Button className="ms-auto" disabled={disabled} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
    </div>
  );
};

const Picker: React.FC<{ label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }> = ({ label, value, options, onChange }) => {
  const { t } = useLang();
  return (
    <Form.Select className="w-auto" aria-label={t(label)} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </Form.Select>
  );
};

/** Report cards of one year, all that were loaded or only that of one student. */
const ReportCards: React.FC<{ load: (year: string) => Promise<ReportCard[]>; only?: string; staff?: boolean }> = ({ load, only, staff }) => {
  const { t } = useLang();
  const [year, setYear] = useState('');
  const { data, setData, loading, error } = useLoad(() => load(year), [year]);
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (loading && !data) return <Loading />;
  const cards = (data || []).filter((c) => !only || c.studentId === only);
  const years = Array.from(new Set((data || []).flatMap((c) => c.years))).sort().reverse();
  return (
    <>
      <Bar disabled={!cards.length}>
        <Picker label="Academic year" value={year || cards[0]?.academicYear || ''} options={years.map((y) => ({ value: y, label: y }))} onChange={setYear} />
      </Bar>
      {cards.length === 0 && <Empty>{t('Nobody is in this class')}</Empty>}
      {cards.map((c) => (
        <ReportCardSheet
          key={`${c.studentId}-${c.academicYear}`}
          card={c}
          onChange={staff ? (changed) => setData((all) => (all || []).map((x) => (x.studentId === changed.studentId ? changed : x))) : undefined}
        />
      ))}
    </>
  );
};

const HallTickets: React.FC<{ classId: string; students: Student[] }> = ({ classId, students }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const { data, loading, error } = useLoad(() => examService.list({ classId }), [classId]);
  const [chosen, setChosen] = useState('');
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (loading) return <Loading />;
  const groups = upcomingGroups(data || [], classId, today);
  const group = groups.find((g) => g.key === chosen) || groups[0];
  if (!group) return <Empty icon="bi-calendar-event">{t('No upcoming exams')}</Empty>;
  return (
    <>
      <Bar disabled={!students.length}><Picker label="Exam" value={group.key} options={groups.map((g) => ({ value: g.key, label: g.name }))} onChange={setChosen} /></Bar>
      {students.map((s) => <HallTicket key={s.id} student={s} group={group} />)}
    </>
  );
};

const IdCards: React.FC<{ students: Student[] }> = ({ students }) => (
  <>
    <Bar />
    <div className="id-cards">{students.map((s) => <IdCard key={s.id} student={s} />)}</div>
  </>
);

const ClassDocuments: React.FC<{ kind: Kind; classId: string; only: string; students: Student[] }> = ({ kind, classId, only, students }) => {
  const { t } = useLang();
  const shown = students.filter((s) => !only || s.id === only);
  if (kind === 'report') return <ReportCards load={(year) => reportCardService.ofClass(classId, year)} only={only} staff />;
  if (shown.length === 0) return <Empty>{t('Nobody is in this class')}</Empty>;
  if (kind === 'ticket') return <HallTickets classId={classId} students={shown} />;
  return <IdCards students={shown} />;
};

/** For staff: one kind of document for a whole class or one of its students. */
export const Documents: React.FC = () => {
  const { t } = useLang();
  const { office, classId, picker, loading, error } = useClassPicker();
  const [kind, setKind] = useState<Kind>('report');
  const [only, setOnly] = useState('');
  const students = useLoad(async () => {
    setOnly('');
    if (!classId) return [];
    return (await studentService.getStudentsByClass(classId)).filter((s) => s.isActive)
      .sort((a, b) => (a.rollNumber || '').localeCompare(b.rollNumber || '', undefined, { numeric: true }) || fullName(a).localeCompare(fullName(b)));
  }, [classId]);
  return (
    <Page
      title={t('Documents')}
      actions={classId && (
        <>
          {picker}
          <Picker label="Student" value={only} options={[{ value: '', label: t('Whole class') }, ...(students.data || []).map((s) => ({ value: s.id, label: fullName(s) }))]} onChange={setOnly} />
        </>
      )}
      error={error || students.error}
      loading={loading || students.loading}
    >
      {!classId ? <Empty icon="bi-door-open">{t(office ? 'Create a class first' : 'No class is assigned to you yet. Ask the school office.')}</Empty> : (
        <>
          <Kinds kinds={office ? ['report', 'ticket', 'card'] : ['report', 'ticket']} kind={kind} onChange={setKind} />
          <ClassDocuments key={classId} kind={kind} classId={classId} only={only} students={students.data || []} />
        </>
      )}
    </Page>
  );
};

const OwnDocuments: React.FC<{ student: Student }> = ({ student }) => {
  const { rules } = useSchool();
  const [kind, setKind] = useState<Kind>('report');
  const kinds: Kind[] = ['report', 'ticket'];
  // Who has left the school has no card any more
  if (student.isActive !== false) kinds.push('card');
  if (isOn(rules, 'requests')) kinds.push('certificate');
  return (
    <>
      <Kinds kinds={kinds} kind={kind} onChange={setKind} />
      {kind === 'report' && <ReportCards load={async (year) => [await reportCardService.ofStudent(student.id, year)]} />}
      {kind === 'ticket' && <HallTickets classId={student.classId} students={[student]} />}
      {kind === 'card' && <IdCards students={[student]} />}
      {kind === 'certificate' && <FamilyRequests studentId={student.id} kinds={['CERTIFICATE']} certificatesOnly />}
    </>
  );
};

export const StudentDocuments: React.FC = () => <OwnPage title="Documents">{(me) => <OwnDocuments student={me} />}</OwnPage>;

export const ParentDocuments: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('Documents')}>{(child) => <OwnDocuments student={child} />}</ChildPage>;
};
