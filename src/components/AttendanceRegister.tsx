import React, { useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { AttendanceRegisterMonth, attendanceRegisterService, RegisterDay } from '../services/attendanceRegisterService';
import { Attendance, SchoolClass } from '../types';
import { classChoices, formatMonth, formatPercent, parseDate, readable } from '../utils/format';
import { Empty, Loading } from './Page';
import { Paper } from './Paper';

type Status = Attendance['status'];
/** The same letters as where attendance is taken. */
const LETTERS: Record<Status, string> = { PRESENT: 'P', ABSENT: 'A', LATE: 'L', HALF_DAY: 'H', EXCUSED: 'E' };
const STATUSES = Object.keys(LETTERS) as Status[];

/** The sheet of one class and month: students down, days across. */
export const RegisterPaper: React.FC<{ register: AttendanceRegisterMonth }> = ({ register }) => {
  const { t } = useLang();
  const { rules } = useSchool();
  const { days, students } = register;
  const min = rules?.minAttendancePercentage;
  const shade = (d: RegisterDay) => (d.closed ? 'closed' : undefined);
  const holidays = days.filter((d) => d.closed === 'HOLIDAY');
  const count = (d: RegisterDay, statuses: Status[]) => {
    const marks = students.map((s) => s.marks[d.date]).filter(Boolean);
    return marks.length ? marks.filter((m) => statuses.includes(m)).length : '';
  };
  return (
    <Paper
      title={<>{t('Attendance register')}<div className="small">{formatMonth(register.month)}</div></>}
      signatures={[register.classTeacher || t('Class teacher')]}
    >
      <div className="d-flex flex-wrap gap-4 mb-2">
        <span>{t('Class')}: <strong>{register.className}</strong></span>
        {register.classTeacher && <span>{t('Class teacher')}: <strong>{register.classTeacher}</strong></span>}
        <span>{t('Students')}: <strong>{students.filter((s) => !s.left).length}</strong></span>
        <span>{t('Days with attendance')}: <strong>{register.markedDays}</strong></span>
      </div>
      <div className="register-scroll">
        <table className="register-table">
          <thead>
            <tr>
              <th>{t('Roll number')}</th>
              <th className="name">{t('Name')}</th>
              {days.map((d) => (
                <th key={d.date} className={shade(d)} title={d.title || undefined}>
                  {Number(d.date.slice(8))}
                  <div className="fw-normal">{parseDate(d.date)?.toLocaleDateString(undefined, { weekday: 'narrow' })}</div>
                </th>
              ))}
              {STATUSES.map((s) => <th key={s} title={t(readable(s))}>{LETTERS[s]}</th>)}
              <th>%</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.studentId}>
                <td>{s.rollNumber || '-'}</td>
                <td className="name">{s.name}{s.left && <span className="text-muted"> ({t('left the class')})</span>}</td>
                {days.map((d) => {
                  const mark = s.marks[d.date];
                  return <td key={d.date} className={mark === 'ABSENT' ? 'absent' : shade(d)}>{mark ? LETTERS[mark] : ''}</td>;
                })}
                {[s.present, s.absent, s.late, s.halfDays, s.excused].map((n, i) => <td key={i}>{n}</td>)}
                <td className={s.percentage != null && min != null && s.percentage < min ? 'absent' : undefined}>{formatPercent(s.percentage)}</td>
              </tr>
            ))}
            {([['Present', ['PRESENT', 'LATE', 'HALF_DAY']], ['Absent', ['ABSENT']]] as [string, Status[]][]).map(([label, statuses]) => (
              <tr key={label} className="fw-bold">
                <td></td>
                <td className="name">{t(label)}</td>
                {days.map((d) => <td key={d.date} className={shade(d)}>{count(d, statuses)}</td>)}
                <td colSpan={STATUSES.length + 1}></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="small text-muted mt-2">
        {STATUSES.map((s) => `${LETTERS[s]} = ${t(readable(s))}`).join(', ')}
        {holidays.length > 0 && <div>{t('Holiday')}: {holidays.map((d) => `${Number(d.date.slice(8))}${d.title ? ` ${d.title}` : ''}`).join(', ')}</div>}
      </div>
    </Paper>
  );
};

/** Choose a class and a month, see its register and print it. For the office, the principal and teachers. */
export const AttendanceRegister: React.FC<{ classes: SchoolClass[]; initialClassId?: string }> = ({ classes, initialClassId }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const [classId, setClassId] = useState(classes.find((c) => c.id === initialClassId)?.id || classChoices(classes)[0]?.value || '');
  const [month, setMonth] = useState(today.slice(0, 7));
  const { data, loading, error } = useLoad(() => attendanceRegisterService.month(classId, month), [classId, month]);
  const shown = !loading && !error ? data : null;
  return (
    <div className="attendance-register">
      {/* A month is wider than it is long */}
      <style>{'@page { size: A4 landscape; margin: 8mm; }'}</style>
      <Card className="border-0 shadow-sm mb-3 d-print-none">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={4}>
              <Form.Group controlId="registerClass">
                <Form.Label>{t('Class')}</Form.Label>
                <Form.Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                  {classChoices(classes).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="registerMonth">
                <Form.Label>{t('Month')}</Form.Label>
                <Form.Control type="month" value={month} onChange={(e) => /^\d{4}-\d{2}$/.test(e.target.value) && setMonth(e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={4} className="text-md-end">
              <Button disabled={!shown?.students.length} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      {error && <Alert variant="danger">{error}</Alert>}
      {loading && <Loading />}
      {shown && (shown.students.length === 0
        ? <Empty icon="bi-people">{t('There are no students in this class')}</Empty>
        : <RegisterPaper register={shown} />)}
    </div>
  );
};
