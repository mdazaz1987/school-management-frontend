import React, { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Modal, Nav, Row, Table } from 'react-bootstrap';
import { ListTable } from './ListTable';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { attendanceService } from '../services/attendanceService';
import { correctionService } from '../services/correctionService';
import { FamilyLeave, leaveService } from '../services/leaveService';
import { Attendance } from '../types';
import { dayKinds, yearMonths } from '../utils/attendanceYear';
import { formatDate, formatPercent, isoDay, monthOfDay, parseDate, readable } from '../utils/format';
import { AttendanceMonths } from './AttendanceMonths';
import { LeaveApprovals } from './LeaveApprovals';
import { LeaveTable } from './LeaveTable';
import { Empty, Loading, StatCard } from './Page';
import { StatusBadge } from './StatusBadge';
import { StudentLeaveDialog } from './StudentLeaveDialog';
import { YearCalendar } from './YearCalendar';

const STATUSES: Attendance['status'][] = ['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'EXCUSED'];

export type AttendanceTab = 'month' | 'day' | 'leave';

interface AttendanceViewProps {
  studentId: string;
  /** For the family: asks for leave and corrections. Without it the page is only for reading. */
  leave?: FamilyLeave;
  asParent?: boolean;
  firstTab?: AttendanceTab;
}

/** Attendance of one student in this academic year: by month, by day, and the leave. */
export const AttendanceView: React.FC<AttendanceViewProps> = ({ studentId, leave, asParent, firstTab = 'month' }) => {
  const { t } = useLang();
  const { rules, today } = useSchool();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [tab, setTab] = useState(firstTab);
  const tabs = useRef<HTMLDivElement>(null);
  const [applying, setApplying] = useState(false);
  const [asking, setAsking] = useState(false);
  const [form, setForm] = useState({ date: today, requestedStatus: 'PRESENT' as Attendance['status'], reason: '' });
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');

  // The whole academic year, and the days of the chosen month
  const year = useLoad(() => attendanceService.getSummary(studentId), [studentId]);
  const [y, m] = month.split('-').map(Number);
  const days = useLoad(
    () => attendanceService.getByStudent(studentId, { startDate: `${month}-01`, endDate: isoDay(new Date(y, m, 0)) }),
    [studentId, month]
  );
  const leaves = useLoad(async () => (leave ? leave.mine() : []), [studentId]);
  const requests = useLoad(() => correctionService.ofStudent(studentId), [studentId]);

  useEffect(() => setMessage(''), [studentId]);

  const ask = (date: string) => {
    setForm({ date, requestedStatus: 'PRESENT', reason: '' });
    setFormError('');
    setAsking(true);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await correctionService.request({ studentId, ...form });
      setAsking(false);
      setMessage(t('Your request has been sent.'));
      requests.reload();
    } catch (err) {
      setFormError(errorText(err));
    }
  };

  const cancelLeave = async (id: string) => {
    try {
      await leave!.cancel(id);
      leaves.reload();
      year.reload();
    } catch (err) {
      leaves.setError(errorText(err));
    }
  };

  const openMonth = (chosen: string) => {
    setMonth(chosen);
    setTab('day');
    tabs.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const s = year.data;
  const months = yearMonths(rules?.academicYearStartMonth ?? 4, today);
  const min = s?.minAttendancePercentage ?? rules?.minAttendancePercentage;
  const low = !!s?.totalDays && min != null && s.attendancePercentage != null && s.attendancePercentage < min;
  const records = [...(days.data || [])].sort((a, b) => b.date.localeCompare(a.date));
  const error = year.error || days.error || leaves.error;
  const TABS: [AttendanceTab, string, string][] = [
    ['month', 'Month-wise', 'bi-bar-chart'],
    ['day', 'Day-wise', 'bi-calendar3'],
    ...(leave ? [['leave', 'Leave history', 'bi-calendar-x'] as [AttendanceTab, string, string]] : []),
  ];

  return (
    <>
      {error && <Alert variant="danger">{t(error)}</Alert>}
      {message && <Alert variant="success" dismissible onClose={() => setMessage('')}>{message}</Alert>}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <span className="text-muted">{t('Academic year')}: {monthOfDay(`${months[0]}-01`)} - {monthOfDay(`${months[11]}-01`)}</span>
        {leave && (
          <div className="d-flex flex-wrap gap-2">
            <Button variant="outline-primary" onClick={() => ask(today)}>{t('Ask for a correction')}</Button>
            <Button onClick={() => setApplying(true)}><i className="bi bi-calendar-x me-2"></i>{t('Apply for Leave')}</Button>
          </div>
        )}
      </div>
      <Row className="g-3 mb-3">
        <Col xs={6} lg={3}><StatCard label={t('This academic year')} value={s?.totalDays ? formatPercent(s.attendancePercentage) : '-'} icon="bi-graph-up" color={low ? 'danger' : 'success'} /></Col>
        <Col xs={6} lg={3}><StatCard label={t('Days present')} value={s ? `${s.presentDays} / ${s.totalDays}` : '-'} icon="bi-check-circle" color="success" /></Col>
        <Col xs={6} lg={3}><StatCard label={t('Absent')} value={s?.absentDays ?? '-'} icon="bi-x-circle" color="danger" /></Col>
        <Col xs={6} lg={3}><StatCard label={t('Late')} value={s?.lateDays ?? '-'} icon="bi-clock" color="warning" /></Col>
      </Row>
      {low && <Alert variant="warning">{t('Attendance is below the {min} the school asks for.', { min: formatPercent(min) })}</Alert>}
      {asParent && <LeaveApprovals title={t('Waiting for you')} service={leaveService.parent} onDecided={leaves.reload} hideWhenEmpty />}

      <Nav ref={tabs} variant="pills" activeKey={tab} onSelect={(k) => setTab(k as AttendanceTab)} className="mb-3">
        {TABS.map(([key, label, icon]) => <Nav.Item key={key}><Nav.Link eventKey={key}><i className={`bi ${icon} me-2 d-none d-sm-inline`}></i>{t(label)}</Nav.Link></Nav.Item>)}
      </Nav>

      {tab === 'month' && (s ? <AttendanceMonths months={months} summary={s} min={min} today={today} onMonth={openMonth} /> : year.loading && <Loading />)}

      {tab === 'leave' && (
        <Card className="border-0 shadow-sm mb-4">
          {leaves.loading && !leaves.data ? <Loading /> : <LeaveTable leaves={leaves.data || []} onCancel={(l) => cancelLeave(l.id)} />}
        </Card>
      )}

      {tab === 'day' && (<>
      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white">
          <Form.Control type="month" aria-label={t('Month')} style={{ maxWidth: 200 }} max={today.slice(0, 7)} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </Card.Header>
        {days.loading ? <Loading /> : records.length === 0 ? (
          <Empty icon="bi-calendar-check">{t('No attendance in this month')}</Empty>
        ) : (
          <ListTable>
            <thead><tr><th>{t('Date')}</th><th>{t('Day')}</th><th>{t('Status')}</th><th>{t('Remarks')}</th><th></th></tr></thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{formatDate(r.date)}</td>
                  <td>{parseDate(r.date)?.toLocaleDateString(undefined, { weekday: 'long' })}</td>
                  <td>{r.status === 'EXCUSED' ? <Badge bg="info">{t('Leave')}</Badge> : <StatusBadge status={r.status} />}</td>
                  <td>{r.remarks || '-'}</td>
                  <td className="text-end">
                    {leave && r.status !== 'PRESENT' && <Button size="sm" variant="link" onClick={() => ask(r.date)}>{t('Ask for a correction')}</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>

      {!!requests.data?.length && (
        <Card className="border-0 shadow-sm mb-4">
          <Card.Header className="bg-white"><h5 className="mb-0">{t('Requested corrections')}</h5></Card.Header>
          <Table responsive className="mb-0 align-middle">
            <thead><tr><th>{t('Date')}</th><th>{t('Marked as')}</th><th>{t('Should be')}</th><th>{t('Reason')}</th><th>{t('Status')}</th></tr></thead>
            <tbody>
              {requests.data.map((r) => (
                <tr key={r.id}>
                  <td>{formatDate(r.date)}</td>
                  <td><StatusBadge status={r.currentStatus} /></td>
                  <td><StatusBadge status={r.desiredStatus} /></td>
                  <td>{r.reason}</td>
                  <td><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      </>)}

      {s && (
        <Card className="border-0 shadow-sm">
          <Card.Header className="bg-white"><h5 className="mb-0">{t('The whole year at a glance')}</h5></Card.Header>
          <Card.Body><YearCalendar months={months} summary={s.months || []} kindOf={dayKinds(s.records || [], rules, leaves.data || [])} today={today} onMonth={openMonth} /></Card.Body>
        </Card>
      )}

      {leave && (
        <StudentLeaveDialog
          show={applying}
          onHide={() => setApplying(false)}
          onApply={leave.apply}
          onDone={() => {
            setApplying(false);
            setTab('leave');
            setMessage(t('Your leave request has been sent.'));
            leaves.reload();
          }}
          note={t(asParent ? 'The class teacher or the school office decides about it.' : 'Your parent is asked first, then your class teacher or the school office.')}
        />
      )}

      <Modal show={asking} onHide={() => setAsking(false)}>
        <Form onSubmit={send}>
          <Modal.Header closeButton><Modal.Title>{t('Ask for a correction')}</Modal.Title></Modal.Header>
          <Modal.Body>
            {formError && <Alert variant="danger">{formError}</Alert>}
            <Form.Group className="mb-3" controlId="correctionDate">
              <Form.Label>{t('Date')}</Form.Label>
              <Form.Control type="date" required max={today} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Form.Group>
            <Form.Group className="mb-3" controlId="correctionStatus">
              <Form.Label>{t('Should be')}</Form.Label>
              <Form.Select value={form.requestedStatus} onChange={(e) => setForm({ ...form, requestedStatus: e.target.value as Attendance['status'] })}>
                {STATUSES.map((x) => <option key={x} value={x}>{t(readable(x))}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group controlId="correctionReason">
              <Form.Label>{t('Reason')}</Form.Label>
              <Form.Control as="textarea" rows={3} required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setAsking(false)}>{t('Cancel')}</Button>
            <Button type="submit" disabled={!form.reason.trim()}>{t('Send')}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
};
