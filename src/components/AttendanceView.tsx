import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Form, Modal, ProgressBar, Row, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { attendanceService } from '../services/attendanceService';
import { correctionService } from '../services/correctionService';
import { Attendance } from '../types';
import { formatDate, formatPercent, isoDay, parseDate, readable } from '../utils/format';
import { Empty, Loading, StatCard } from './Page';
import { StatusBadge } from './StatusBadge';

const STATUSES: Attendance['status'][] = ['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'EXCUSED'];

const monthName = (month: string) => parseDate(`${month}-01`)?.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

/** Attendance of one student, with asking for a correction. Used by the student and by the parents. */
export const AttendanceView: React.FC<{ studentId: string; readOnly?: boolean }> = ({ studentId, readOnly }) => {
  const { t } = useLang();
  const { rules, today } = useSchool();
  const [month, setMonth] = useState(today.slice(0, 7));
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

  const s = year.data;
  const min = s?.minAttendancePercentage ?? rules?.minAttendancePercentage;
  const low = s?.attendancePercentage != null && min != null && s.attendancePercentage < min;
  const records = [...(days.data || [])].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      {(year.error || days.error) && <Alert variant="danger">{year.error || days.error}</Alert>}
      {message && <Alert variant="success" dismissible onClose={() => setMessage('')}>{message}</Alert>}
      <Row className="g-3 mb-3">
        <Col sm={6} lg={3}><StatCard label={t('This academic year')} value={formatPercent(s?.attendancePercentage)} icon="bi-graph-up" color={low ? 'danger' : 'success'} /></Col>
        <Col sm={6} lg={3}><StatCard label={t('Days present')} value={s ? `${s.presentDays} / ${s.totalDays}` : '-'} icon="bi-check-circle" color="success" /></Col>
        <Col sm={6} lg={3}><StatCard label={t('Absent')} value={s?.absentDays ?? '-'} icon="bi-x-circle" color="danger" /></Col>
        <Col sm={6} lg={3}><StatCard label={t('Late')} value={s?.lateDays ?? '-'} icon="bi-clock" color="warning" /></Col>
      </Row>
      {low && <Alert variant="warning">{t('Attendance is below the {min} the school asks for.', { min: formatPercent(min) })}</Alert>}

      {!!s?.months?.length && (
        <Card className="border-0 shadow-sm mb-4">
          <Card.Header className="bg-white"><h5 className="mb-0">{t('Month by month')}</h5></Card.Header>
          <Table responsive hover className="mb-0 align-middle">
            <thead>
              <tr>
                <th>{t('Month')}</th><th style={{ minWidth: 110 }}>{t('Attendance')}</th><th className="text-end">{t('School days')}</th><th className="text-end">{t('Present')}</th><th className="text-end">{t('Absent')}</th>
                <th className="text-end">{t('Late')}</th><th className="text-end">{t('Half Day')}</th><th className="text-end">{t('Excused')}</th>
              </tr>
            </thead>
            <tbody>
              {s.months.map((x) => {
                const below = x.attendancePercentage != null && min != null && x.attendancePercentage < min;
                return (
                  <tr key={x.month} className={x.month === month ? 'table-active' : ''}>
                    <td><Button variant="link" className="p-0 text-nowrap" onClick={() => setMonth(x.month)}>{monthName(x.month)}</Button></td>
                    <td>
                      <div className={below ? 'text-danger fw-bold' : ''}>{formatPercent(x.attendancePercentage)}</div>
                      {x.attendancePercentage != null && <ProgressBar style={{ height: 6 }} now={x.attendancePercentage} variant={below ? 'danger' : 'success'} aria-hidden />}
                    </td>
                    {[x.totalDays, x.presentDays, x.absentDays, x.lateDays, x.halfDays, x.excusedDays].map((n, i) => <td key={i} className="text-end">{n}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
      )}

      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
          <Form.Control type="month" aria-label={t('Month')} style={{ maxWidth: 200 }} max={today.slice(0, 7)} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          {!readOnly && <Button size="sm" variant="outline-primary" onClick={() => ask(today)}>{t('Ask for a correction')}</Button>}
        </Card.Header>
        {days.loading ? <Loading /> : records.length === 0 ? (
          <Empty icon="bi-calendar-check">{t('No attendance in this month')}</Empty>
        ) : (
          <Table responsive hover className="mb-0 align-middle">
            <thead><tr><th>{t('Date')}</th><th>{t('Day')}</th><th>{t('Status')}</th><th>{t('Remarks')}</th><th></th></tr></thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{formatDate(r.date)}</td>
                  <td>{parseDate(r.date)?.toLocaleDateString(undefined, { weekday: 'long' })}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>{r.remarks || '-'}</td>
                  <td className="text-end">
                    {!readOnly && r.status !== 'PRESENT' && <Button size="sm" variant="link" onClick={() => ask(r.date)}>{t('Ask for a correction')}</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {!!requests.data?.length && (
        <Card className="border-0 shadow-sm">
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
