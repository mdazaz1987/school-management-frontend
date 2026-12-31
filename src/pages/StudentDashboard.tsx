import React, { useState } from 'react';
import { Button, Card, Col, ListGroup, Row, Table } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { CalendarWidget } from '../components/CalendarWidget';
import { HomeworkCard } from '../components/HomeworkCard';
import { LeaveTable } from '../components/LeaveTable';
import { StudentLeaveDialog } from '../components/StudentLeaveDialog';
import { MessagesCard } from '../components/MessagesCard';
import { Empty, Page, StatCard } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { schoolClock } from '../components/TimetableGrid';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import apiService, { errorText } from '../services/api';
import { leaveService } from '../services/leaveService';
import { studentService } from '../services/studentService';
import { isOn } from '../utils/features';
import { daysUntil, formatDate, formatPercent, readable, shortTime } from '../utils/format';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const { rules, today } = useSchool();
  const { t } = useLang();
  const navigate = useNavigate();
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState('');

  const { data, loading, error, setError } = useLoad(async () => {
    const me = await studentService.getMe();
    const [dashboard, assignments, timetable, attendance] = await Promise.all([
      studentService.getStudentDashboard(me.id),
      studentService.getAssignments(me.id),
      apiService.get<any>(`/students/${me.id}/portal/timetable`).catch(() => null),
      apiService.get<any>(`/students/${me.id}/portal/attendance/today`).catch(() => null),
    ]);
    const byId = new Map(assignments.map((a) => [a.id, a]));
    return { me, dashboard, byId, periods: (timetable?.entries || []) as any[], attendance };
  }, [user?.id]);
  const leaves = useLoad(() => leaveService.student.mine(), [user?.id]);

  const holiday = rules?.holidays?.includes(today);
  const { day, time } = schoolClock(rules?.timezone);
  const lessons = holiday ? [] : (data?.periods || []).filter((p) => p.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const d = data?.dashboard;
  const isQuiz = (type?: string) => type === 'QUIZ' || type === 'EXAM';
  const pending = (d?.pendingAssignments || []).filter((a) => isOn(rules, 'onlineLearning') || !isQuiz(a.type));
  const low = d?.attendancePercentage != null && d.attendancePercentage < (d.minAttendancePercentage ?? 0);

  const withdraw = async (id: string) => {
    try {
      await leaveService.student.cancel(id);
      leaves.reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('student.dashboard.welcome', { name: user?.firstName || '' })}
      subtitle={data?.me.className}
      actions={<Button variant="outline-primary" onClick={() => setApplying(true)}><i className="bi bi-calendar-x me-2"></i>{t('Apply for Leave')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading}
    >
      {d && (
        <>
          <MessagesCard />

          <Row className="g-3 mb-4">
            <Col xs={6} xl={3}>
              <StatCard label={t('Attendance')} value={formatPercent(d.attendancePercentage)} icon="bi-calendar-check" color={low ? 'danger' : 'success'} onClick={() => navigate('/student/attendance')} />
            </Col>
            <Col xs={6} xl={3}>
              <StatCard label={t('Average in exams')} value={formatPercent(d.averageGrade)} icon="bi-star" onClick={() => navigate('/student/exams')} />
            </Col>
            <Col xs={6} xl={3}>
              <StatCard label={t('Work to hand in')} value={d.pendingCount} icon="bi-file-text" color="warning" onClick={() => navigate('/student/assignments')} />
            </Col>
            <Col xs={6} xl={3}>
              <StatCard label={t('Upcoming exams')} value={d.upcomingExams} icon="bi-clipboard-check" color="info" onClick={() => navigate('/student/exams')} />
            </Col>
          </Row>
          {low && (
            <p className="text-danger">
              <i className="bi bi-exclamation-triangle me-2"></i>
              {t('Your attendance is below the {min} the school asks for.', { min: formatPercent(d.minAttendancePercentage) })}
            </p>
          )}

          <Row className="g-3 mb-4">
            <Col lg={4}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">{t("Today's classes")}</h5>
                  {data?.attendance?.status && <StatusBadge status={data.attendance.status} />}
                </Card.Header>
                {lessons.length === 0 ? (
                  <Empty icon="bi-calendar3">{t(holiday ? 'Today is a holiday. There are no classes.' : 'No classes today')}</Empty>
                ) : (
                  <ListGroup variant="flush">
                    {lessons.map((p, i) => (
                      <ListGroup.Item key={i} active={false} className={shortTime(p.startTime) <= time && time < shortTime(p.endTime) ? 'bg-success bg-opacity-10' : ''}>
                        <strong>{p.subjectName || t(readable(p.periodType))}</strong>
                        <div className="small text-muted">
                          {[`${shortTime(p.startTime)} - ${shortTime(p.endTime)}`, p.teacherName, p.room && `${t('Room')} ${p.room}`].filter(Boolean).join(' • ')}
                        </div>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
              </Card>
            </Col>
            <Col lg={8}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">{t('Work to hand in')}</h5>
                  <Link to="/student/assignments" className="small">{t('View all')}</Link>
                </Card.Header>
                {pending.length === 0 ? (
                  <Empty icon="bi-check2-circle">{t('Nothing to hand in')}</Empty>
                ) : (
                  <ListTable>
                    <thead><tr><th>{t('Title')}</th><th>{t('Subject')}</th><th>{t('Due date')}</th><th></th></tr></thead>
                    <tbody>
                      {pending.map((a) => {
                        const left = daysUntil(a.dueDate, rules?.timezone);
                        const quiz = isQuiz(a.type);
                        return (
                          <tr key={a.id}>
                            <td>{a.title}</td>
                            <td>{a.subject || '-'}</td>
                            <td className={left !== null && left <= 1 ? 'text-danger fw-bold' : ''}>{formatDate(a.dueDate)}</td>
                            <td className="text-end">
                              <Button size="sm" onClick={() => navigate(quiz ? '/student/quizzes' : `/student/assignments?open=${a.id}`)}>
                                {t(quiz ? 'Start' : 'Hand in')}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </ListTable>
                )}
              </Card>
            </Col>
          </Row>

          <HomeworkCard classId={data?.me.classId} to="/student/diary" />

          <Row className="g-3 mb-4">
            <Col lg={8}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-white"><h5 className="mb-0">{t('Recently handed in')}</h5></Card.Header>
                {d.recentSubmissions.length === 0 ? (
                  <Empty>{t('Nothing handed in yet')}</Empty>
                ) : (
                  <Table responsive className="mb-0 align-middle">
                    <thead><tr><th>{t('Title')}</th><th>{t('Subject')}</th><th>{t('Handed in on')}</th><th>{t('Marks')}</th><th>{t('Status')}</th></tr></thead>
                    <tbody>
                      {d.recentSubmissions.map((s) => {
                        const a = data?.byId.get(s.assignmentId);
                        return (
                          <tr key={s.id}>
                            <td>{a?.title || '-'}</td>
                            <td>{a?.subject || '-'}</td>
                            <td>{formatDate(s.submittedAt)}</td>
                            <td>{s.marksObtained ?? '-'}</td>
                            <td><StatusBadge status={s.status} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                )}
              </Card>
            </Col>
            <Col lg={4}><CalendarWidget /></Col>
          </Row>

          {!!leaves.data?.length && (
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-white"><h5 className="mb-0">{t('My leave')}</h5></Card.Header>
              <LeaveTable leaves={leaves.data.slice(0, 5)} onCancel={(l) => withdraw(l.id)} />
            </Card>
          )}
        </>
      )}
      <StudentLeaveDialog
        show={applying}
        onHide={() => setApplying(false)}
        onApply={leaveService.student.apply}
        onDone={() => {
          setApplying(false);
          setMessage(t('Your leave request has been sent.'));
          leaves.reload();
        }}
        note={t('Your parent is asked first, then your class teacher or the school office.')}
      />
    </Page>
  );
};
