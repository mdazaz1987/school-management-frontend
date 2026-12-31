import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, ButtonGroup, Card, Col, Form, Row } from 'react-bootstrap';
import { ListTable } from './ListTable';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { teacherService } from '../services/teacherService';
import { Attendance, SchoolClass } from '../types';
import { classLabel, fullName, parseDate, readable } from '../utils/format';
import { DAYS } from './TimetableGrid';
import { Empty, Loading } from './Page';

type Status = Attendance['status'];
const STATUSES: { value: Status; short: string; color: string }[] = [
  { value: 'PRESENT', short: 'P', color: 'success' },
  { value: 'ABSENT', short: 'A', color: 'danger' },
  { value: 'LATE', short: 'L', color: 'warning' },
  { value: 'HALF_DAY', short: 'H', color: 'secondary' },
  { value: 'EXCUSED', short: 'E', color: 'info' },
];
const RULES: Record<string, string> = {
  FIRST_PERIOD_TEACHER: 'Only the teacher of the first period can take the attendance of this class on this day.',
  CLASS_TEACHER: 'Only the class teacher can take the attendance of this class.',
  ANY_CLASS_TEACHER: 'Only teachers of this class can take its attendance.',
};

interface AttendanceSheetProps {
  classes: SchoolClass[];
  initialClassId?: string;
  initialDate?: string;
}

/** Takes the attendance of a class for one day, or corrects what was taken. For teachers and the office. */
export const AttendanceSheet: React.FC<AttendanceSheetProps> = ({ classes, initialClassId, initialDate }) => {
  const { t } = useLang();
  const { rules, today } = useSchool();
  const [classId, setClassId] = useState(initialClassId || classes[0]?.id || '');
  const [date, setDate] = useState(initialDate || today);
  const [search, setSearch] = useState('');
  const [marks, setMarks] = useState<Record<string, { status?: Status; remarks: string }>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const { data, loading, error, setError, reload } = useLoad(async () => {
    if (!classId || !date) return null;
    const [students, records, permission] = await Promise.all([
      teacherService.getClassStudents(classId),
      teacherService.getClassAttendance(classId, date, date),
      teacherService.checkAttendanceAuthorization(classId, date),
    ]);
    return { students, records: new Map(records.map((r) => [r.studentId, r])), permission };
  }, [classId, date]);

  // What is saved already is shown, so that opening the page never overwrites it
  useEffect(() => {
    const next: typeof marks = {};
    data?.students.forEach((s) => {
      const r = data.records.get(s.id);
      next[s.id] = { status: r?.status, remarks: r?.remarks || '' };
    });
    setMarks(next);
  }, [data]);

  useEffect(() => setMessage(''), [classId, date]);

  const weekday = parseDate(date) ? DAYS[(parseDate(date)!.getDay() + 6) % 7] : '';
  const free = rules?.holidays?.includes(date) || rules?.weekendDays?.includes(weekday);
  const mayMark = !!data?.permission.allowed;
  const students = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.students || []).filter((s) => !q || `${fullName(s)} ${s.rollNumber || ''} ${s.admissionNumber || ''}`.toLowerCase().includes(q));
  }, [data, search]);
  const changed = (data?.students || []).filter((s) => {
    const m = marks[s.id];
    const r = data!.records.get(s.id);
    return m?.status && (m.status !== r?.status || m.remarks !== (r?.remarks || ''));
  });
  const open = (data?.students || []).filter((s) => !marks[s.id]?.status).length;

  const set = (id: string, change: Partial<{ status: Status; remarks: string }>) =>
    setMarks((all) => ({ ...all, [id]: { ...all[id], ...change } }));

  const markRest = () =>
    setMarks((all) => Object.fromEntries(Object.entries(all).map(([id, m]) => [id, { ...m, status: m.status || ('PRESENT' as Status) }])));

  const save = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const queue = [...changed];
      const worker = async () => {
        for (let s = queue.shift(); s; s = queue.shift()) {
          await teacherService.recordAttendance(classId, { studentId: s.id, date, status: marks[s.id].status, remarks: marks[s.id].remarks || undefined });
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      await reload();
      setMessage(t('Attendance saved.'));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3">
            <Col xs={6} md={4}>
              <Form.Group controlId="attendanceClass">
                <Form.Label>{t('Class')}</Form.Label>
                <Form.Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">{t('Choose a class')}</option>
                  {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col xs={6} md={3}>
              <Form.Group controlId="attendanceDate">
                <Form.Label>{t('Date')}</Form.Label>
                <Form.Control type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={5}>
              <Form.Group controlId="attendanceSearch">
                <Form.Label>{t('Search')}</Form.Label>
                <Form.Control value={search} placeholder={t('Name, roll number or admission number')} onChange={(e) => setSearch(e.target.value)} />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      {error && <Alert variant="danger">{error}</Alert>}
      {message && <Alert variant="success">{message}</Alert>}
      {free && <Alert variant="warning"><i className="bi bi-sun me-2"></i>{t('This day is a holiday or weekend in Settings.')}</Alert>}
      {data && !mayMark && <Alert variant="info"><i className="bi bi-lock me-2"></i>{t(RULES[data.permission.rule || ''] || RULES.CLASS_TEACHER)}</Alert>}
      {loading && !data ? <Loading /> : !data ? null : data.students.length === 0 ? (
        <Card className="border-0 shadow-sm"><Empty icon="bi-people">{t('There are no students in this class')}</Empty></Card>
      ) : (
        <Card className="border-0 shadow-sm">
          <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="d-flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <Badge key={s.value} bg={s.color} text={s.color === 'warning' ? 'dark' : undefined}>
                  {t(readable(s.value))}: {Object.values(marks).filter((m) => m.status === s.value).length}
                </Badge>
              ))}
              {open > 0 && <Badge bg="light" text="dark">{t('Not marked')}: {open}</Badge>}
            </div>
            {mayMark && open > 0 && <Button size="sm" variant="outline-success" onClick={markRest}>{t(open === data.students.length ? 'Mark all present' : 'Mark the rest present')}</Button>}
          </Card.Header>
          <ListTable>
            <thead><tr><th data-minor>{t('Roll number')}</th><th data-title>{t('Name')}</th><th data-wide>{t('Status')}</th><th data-wide>{t('Remarks')}</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>{s.rollNumber || '-'}</td>
                  <td>{s.rollNumber && <span className="d-md-none text-muted">{s.rollNumber}. </span>}{fullName(s)}</td>
                  <td>
                    <ButtonGroup size="sm" className="mark-buttons">
                      {STATUSES.map((x) => (
                        <Button
                          key={x.value}
                          title={t(readable(x.value))}
                          aria-label={`${fullName(s)}: ${t(readable(x.value))}`}
                          aria-pressed={marks[s.id]?.status === x.value}
                          variant={marks[s.id]?.status === x.value ? x.color : 'outline-secondary'}
                          disabled={!mayMark}
                          onClick={() => set(s.id, { status: x.value })}
                        >
                          <span className="d-none d-md-inline">{x.short}</span>
                          <span className="d-md-none">{t(readable(x.value))}</span>
                        </Button>
                      ))}
                    </ButtonGroup>
                  </td>
                  {/* On a phone the remark appears once there is something to explain */}
                  <td data-hide={(marks[s.id]?.status || 'PRESENT') === 'PRESENT' && !marks[s.id]?.remarks ? true : undefined}>
                    <Form.Control size="sm" aria-label={`${t('Remarks')} ${fullName(s)}`} disabled={!mayMark} value={marks[s.id]?.remarks || ''} onChange={(e) => set(s.id, { remarks: e.target.value })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
          {mayMark && (
            <Card.Footer className="save-bar bg-white d-flex justify-content-between align-items-center gap-3">
              <small className="text-muted">{changed.length > 0 && <strong className="d-block d-md-none">{t('{count} not saved yet', { count: changed.length })}</strong>}{t('Parents of absent students are told automatically.')}</small>
              <Button onClick={save} disabled={saving || changed.length === 0}>{saving ? t('Saving...') : t('Save attendance')}</Button>
            </Card.Footer>
          )}
        </Card>
      )}
    </>
  );
};
