import React from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { attendanceRegisterService } from '../services/attendanceRegisterService';
import { Empty, Loading, StatCard } from './Page';
import { StatusBadge } from './StatusBadge';

interface AttendanceDayProps {
  date: string;
  onDate: (date: string) => void;
  onOpenClass: (classId: string) => void;
}

/** The whole school on one day: the classes nobody has marked yet, and every student who is not there. */
export const AttendanceDay: React.FC<AttendanceDayProps> = ({ date, onDate, onOpenClass }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const { data, loading, error } = useLoad(() => attendanceRegisterService.day(date), [date]);

  const classes = data?.classes || [];
  const open = data?.day.closed ? [] : classes.filter((c) => c.marked < c.students);
  const sum = (of: 'students' | 'marked' | 'present' | 'absent' | 'late' | 'halfDays' | 'excused') => classes.reduce((n, c) => n + c[of], 0);

  return (
    <>
      <Form.Group controlId="attendanceDay" className="mb-3" style={{ maxWidth: 220 }}>
        <Form.Label>{t('Date')}</Form.Label>
        <Form.Control type="date" max={today} value={date} onChange={(e) => e.target.value && onDate(e.target.value)} />
      </Form.Group>
      {error && <Alert variant="danger">{error}</Alert>}
      {loading ? <Loading /> : !data || error ? null : classes.length === 0 ? <Empty icon="bi-people">{t('No class has students yet')}</Empty> : (
        <>
          {data.day.closed && (
            <Alert variant="warning"><i className="bi bi-sun me-2"></i>{t('This day is a holiday or weekend in Settings.')}{data.day.title && <strong className="ms-2">{data.day.title}</strong>}</Alert>
          )}
          <Row className="g-3 mb-4">
            <Col xs={6} xl={3}><StatCard label={t('Classes not complete')} value={open.length} icon="bi-hourglass-split" color={open.length ? 'warning' : 'success'} /></Col>
            <Col xs={6} xl={3}><StatCard label={t('Absent')} value={sum('absent')} icon="bi-x-circle" color="danger" /></Col>
            <Col xs={6} xl={3}><StatCard label={t('Excused')} value={sum('excused')} icon="bi-calendar-x" color="info" /></Col>
            <Col xs={6} xl={3}><StatCard label={t('Present')} value={`${sum('present') + sum('late') + sum('halfDays')} / ${sum('students')}`} icon="bi-check-circle" color="success" /></Col>
          </Row>

          {!data.day.closed && (
            <Card className="border-0 shadow-sm mb-4">
              <Card.Header className="bg-white"><h5 className="mb-0">{t('Attendance still to be taken')}</h5></Card.Header>
              {open.length === 0 ? <Card.Body className="text-success"><i className="bi bi-check-circle me-2"></i>{t('Every class has taken its attendance.')}</Card.Body> : (
                <Table responsive hover className="mb-0 align-middle">
                  <thead><tr><th>{t('Class')}</th><th>{t('Status')}</th><th>{t('Who takes it')}</th><th></th></tr></thead>
                  <tbody>
                    {open.map((c) => (
                      <tr key={c.classId}>
                        <td>{c.className}</td>
                        <td>
                          {c.marked === 0
                            ? <Badge bg="danger">{t('Not taken')}</Badge>
                            : <Badge bg="warning" text="dark">{t('{marked} of {total} students marked', { marked: c.marked, total: c.students })}</Badge>}
                        </td>
                        <td>{c.takers.join(', ') || <span className="text-danger">{t('No teacher for this class')}</span>}</td>
                        <td className="text-end"><Button size="sm" variant="outline-primary" onClick={() => onOpenClass(c.classId)}>{t('Open')}</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          )}

          <Card className="border-0 shadow-sm mb-4">
            <Card.Header className="bg-white"><h5 className="mb-0">{t('Students who are not there')}</h5></Card.Header>
            {data.missing.length === 0 ? (
              <Empty icon="bi-emoji-smile">{t(sum('marked') ? 'Nobody is marked absent' : 'No attendance has been taken on this day')}</Empty>
            ) : (
              <Table responsive hover className="mb-0 align-middle">
                <thead><tr><th>{t('Class')}</th><th>{t('Roll number')}</th><th>{t('Name')}</th><th>{t('Status')}</th><th>{t('Phone')}</th><th>{t('Remarks')}</th></tr></thead>
                <tbody>
                  {data.missing.map((s) => (
                    <tr key={s.studentId}>
                      <td>{s.className}</td>
                      <td>{s.rollNumber || '-'}</td>
                      <td>{s.name}</td>
                      <td><StatusBadge status={s.status} /></td>
                      <td>{s.phone ? <><a href={`tel:${s.phone}`}>{s.phone}</a>{s.contact && <div className="small text-muted">{s.contact}</div>}</> : '-'}</td>
                      <td>{s.remarks || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </>
      )}
    </>
  );
};
