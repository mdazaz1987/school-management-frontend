import React, { useState } from 'react';
import { Button, Card, Col, ListGroup, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { BirthdayCard } from '../components/BirthdayCard';
import { CalendarWidget } from '../components/CalendarWidget';
import { LeaveDialog, TEACHER_LEAVE_TYPES } from '../components/LeaveDialog';
import { LeaveTable } from '../components/LeaveTable';
import { Empty, Page, StatCard } from '../components/Page';
import { SchoolNumbers } from '../components/SchoolNumbers';
import { StatusBadge } from '../components/StatusBadge';
import { schoolClock } from '../components/TimetableGrid';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { leaveService } from '../services/leaveService';
import { teacherService } from '../services/teacherService';
import { isOn } from '../utils/features';
import { formatDateTime, formatPercent, readable, shortTime } from '../utils/format';

export const TeacherDashboard: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { rules, today } = useSchool();
  const { t } = useLang();
  const navigate = useNavigate();
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState('');

  const { data, loading, error, setError } = useLoad(async () => {
    const [stats, periods, recent] = await Promise.all([
      teacherService.getDashboardStats(),
      teacherService.getTimetable(),
      teacherService.getRecentSubmissions(5),
    ]);
    return { stats, periods, recent };
  }, [user?.id]);
  const leave = useLoad(async () => {
    const [balances, mine] = await Promise.all([leaveService.teacher.balances(), leaveService.teacher.mine()]);
    return { balances, mine };
  }, [user?.id]);

  const { day, time } = schoolClock(rules?.timezone);
  const holiday = rules?.holidays?.includes(today);
  const lessons = holiday ? [] : (data?.periods || []).filter((p) => p.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const s = data?.stats;
  const b = leave.data?.balances;

  const withdraw = async (id: string) => {
    try {
      await leaveService.teacher.cancel(id);
      leave.reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('Welcome, {name}', { name: user?.firstName || '' })}
      actions={
        <>
          <Button onClick={() => navigate('/teacher/attendance')}><i className="bi bi-calendar-check me-2"></i>{t('Take attendance')}</Button>
          <Button variant="outline-primary" onClick={() => navigate('/notifications/create')}><i className="bi bi-megaphone me-2"></i>{t('Send a notification')}</Button>
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading}
    >
      {hasRole('PRINCIPAL') && <><h5>{t('Whole school')}</h5><SchoolNumbers /><h5>{t('My teaching')}</h5></>}
      {s && (
        <Row className="g-3 mb-4">
          <Col xs={6} xl><StatCard label={t('nav.my_classes')} value={s.totalClasses} icon="bi-door-open" onClick={() => navigate('/teacher/my-classes')} /></Col>
          <Col xs={6} xl><StatCard label={t('Students')} value={s.totalStudents} icon="bi-people" color="success" onClick={() => navigate('/teacher/students')} /></Col>
          <Col xs={6} xl><StatCard label={t('Lessons today')} value={holiday ? 0 : s.todayClasses} icon="bi-calendar3" color="info" onClick={() => navigate('/teacher/timetable')} /></Col>
          <Col xs={6} xl><StatCard label={t('To be marked')} value={s.pendingGrading} icon="bi-star" color="warning" onClick={() => navigate('/teacher/grading')} /></Col>
          <Col xs={6} xl><StatCard label={t('Attendance today')} value={formatPercent(s.attendanceToday)} icon="bi-percent" color="success" onClick={() => navigate('/teacher/attendance')} /></Col>
        </Row>
      )}
      <Row className="g-3 mb-4">
        <Col lg={6}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Header className="bg-white"><h5 className="mb-0">{t("Today's classes")}</h5></Card.Header>
            {lessons.length === 0 ? (
              <Empty icon="bi-calendar3">{t(holiday ? 'Today is a holiday. There are no classes.' : 'No classes today')}</Empty>
            ) : (
              <ListGroup variant="flush">
                {lessons.map((p, i) => {
                  const now = shortTime(p.startTime) <= time && time < shortTime(p.endTime);
                  return (
                    <ListGroup.Item key={i} className={`d-flex justify-content-between align-items-center ${now ? 'bg-success bg-opacity-10' : ''}`}>
                      <div>
                        <strong>{p.subjectName || t(readable(p.periodType))}</strong> <span className="text-muted">{p.className}</span>
                        <div className="small text-muted">{[`${shortTime(p.startTime)} - ${shortTime(p.endTime)}`, p.room && `${t('Room')} ${p.room}`].filter(Boolean).join(' • ')}</div>
                      </div>
                      <Button size="sm" variant={now ? 'primary' : 'outline-secondary'} onClick={() => navigate(`/teacher/attendance?classId=${p.classId}`)}>{t('nav.attendance')}</Button>
                    </ListGroup.Item>
                  );
                })}
              </ListGroup>
            )}
          </Card>
        </Col>
        <Col lg={6}><CalendarWidget /></Col>
      </Row>
      <BirthdayCard schoolId={user?.schoolId} />
      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <h5 className="mb-0">{t('Recently handed in')}</h5>
          <Button size="sm" variant="link" onClick={() => navigate('/teacher/grading')}>{t('View all')}</Button>
        </Card.Header>
        {!data?.recent.length ? <Empty>{t('Nothing handed in yet')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Student')}</th><th>{t('Title')}</th><th>{t('Class')}</th><th>{t('Handed in on')}</th><th>{t('Status')}</th><th></th></tr></thead>
            <tbody>
              {data.recent.map((r) => (
                <tr key={r.submissionId}>
                  <td>{r.studentName}</td><td>{r.assignmentTitle}</td><td>{r.className}</td><td>{formatDateTime(r.submittedAt)}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="text-end"><Button size="sm" variant="outline-primary" onClick={() => navigate(`/teacher/grading?assignment=${r.assignmentId}`)}>{t('Open')}</Button></td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h5 className="mb-0">{t('My leave')}</h5>
            {b && (
              <small className="text-muted">
                {t('Privilege Leave')}: {b.usedPrivilege} / {b.allowedPrivilege} • {t('Sick Leave')}: {b.usedSick} / {b.allowedSick}{b.unpaid > 0 && <> • {t('Without pay')}: {b.unpaid}</>} ({t('days used this year')})
              </small>
            )}
          </div>
          <Button size="sm" onClick={() => setApplying(true)}>{t('Apply for Leave')}</Button>
        </Card.Header>
        <LeaveTable leaves={(leave.data?.mine || []).slice(0, 8)} onCancel={(l) => withdraw(l.id)} />
      </Card>
      <LeaveDialog
        show={applying}
        types={TEACHER_LEAVE_TYPES}
        onHide={() => setApplying(false)}
        onApply={leaveService.teacher.apply}
        onDone={() => {
          setApplying(false);
          setMessage(t('Your leave request has been sent.'));
          leave.reload();
        }}
        note={[
          t('The principal or the school office decides about it.'),
          isOn(rules, 'payroll') && t('Privilege and sick leave are paid. Other leave is without pay unless the school office decides otherwise.'),
        ].filter(Boolean).join(' ')}
      />
    </Page>
  );
};
