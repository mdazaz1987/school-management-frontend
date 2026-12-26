import React from 'react';
import { Button, Card, Col, ListGroup, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { BirthdayCard } from '../components/BirthdayCard';
import { CalendarWidget } from '../components/CalendarWidget';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { Empty, Page, StatCard } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { adminService } from '../services/adminService';
import { leaveService } from '../services/leaveService';
import { notificationService } from '../services/notificationService';
import { reportService } from '../services/reportService';
import { subjectService } from '../services/subjectService';
import { BackupWarning } from './settings/BackupSettings';
import { formatDateTime, formatPercent } from '../utils/format';

export const AdminDashboard: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { money, school } = useSchool();
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(async () => {
    const [stats, attendance, subjects, news, finance] = await Promise.all([
      adminService.getSystemStats(),
      adminService.getTodayAttendance(),
      subjectService.getAllSubjects(),
      notificationService.getMyNotifications(),
      reportService.get('finance-summary', {}),
    ]);
    return { stats, attendance, subjects: subjects.filter((s) => s.isActive).length, news: news.slice(0, 5), finance };
  }, [user?.schoolId]);
  const a = data?.attendance;
  const there = a ? a.present + a.late + a.half_day : 0;

  return (
    <Page
      title={t('Welcome, {name}', { name: user?.firstName || '' })}
      subtitle={school?.name}
      actions={
        <>
          <Button onClick={() => navigate('/students/new')}><i className="bi bi-person-plus me-2"></i>{t('Add a student')}</Button>
          <Button variant="outline-primary" onClick={() => navigate('/fees/new')}><i className="bi bi-cash-coin me-2"></i>{t('New fee')}</Button>
          <Button variant="outline-primary" onClick={() => navigate('/notifications/create')}><i className="bi bi-megaphone me-2"></i>{t('Send a notification')}</Button>
        </>
      }
      error={error}
      loading={loading}
    >
      {hasRole('SUPER_ADMIN') && <BackupWarning onOpen={() => navigate('/settings?tab=backups')} />}
      {data?.stats.totalStudents === 0 && (
        <Card className="border-primary mb-4">
          <Card.Body>
            <h5>{t('First steps for your school')}</h5>
            <ol className="mb-0 ps-3">
              {([
                ['Choose the classes and sections', () => navigate('/classes', { state: { choose: true } }), data.stats.totalClasses],
                ['Choose the subjects of each class', () => navigate('/subjects', { state: { choose: true } }), data.subjects],
                ['Add the teachers', () => navigate('/teachers/new'), data.stats.totalTeachers],
                ['Add the students', () => navigate('/students/new'), 0],
              ] as [string, () => void, number][]).map(([label, open, count]) => (
                <li key={label} className="mt-2">
                  <Button variant="link" className="p-0 align-baseline" onClick={open}>{t(label)}</Button>
                  {count > 0 && <span className="text-muted ms-2">({count})</span>}
                </li>
              ))}
            </ol>
          </Card.Body>
        </Card>
      )}
      {data && (
        <Row className="g-3 mb-4">
          <Col sm={6} xl={3}><StatCard label={t('nav.students')} value={data.stats.totalStudents} icon="bi-people" onClick={() => navigate('/students')} /></Col>
          <Col sm={6} xl={3}><StatCard label={t('nav.teachers')} value={data.stats.totalTeachers} icon="bi-person-badge" color="success" onClick={() => navigate('/teachers')} /></Col>
          <Col sm={6} xl={3}><StatCard label={t('nav.classes')} value={data.stats.totalClasses} icon="bi-door-open" color="info" onClick={() => navigate('/classes')} /></Col>
          <Col sm={6} xl={3}><StatCard label={t('nav.subjects')} value={data.subjects} icon="bi-book" color="warning" onClick={() => navigate('/subjects')} /></Col>
        </Row>
      )}
      <Row className="g-3 mb-4">
        <Col lg={4}>
          <Card className="border-0 shadow-sm h-100" role="button" onClick={() => navigate('/attendance')}>
            <Card.Header className="bg-white"><h5 className="mb-0">{t('Attendance today')}</h5></Card.Header>
            {!a?.marked ? <Empty icon="bi-calendar-check">{t('Nobody has taken attendance yet today')}</Empty> : (
              <Card.Body>
                <h3>{formatPercent((there * 100) / a.marked)}</h3>
                <div>{t('Present')}: {a.present} • {t('Absent')}: {a.absent} • {t('Late')}: {a.late}</div>
                <div className="text-muted small">{t('{marked} of {total} students marked', { marked: a.marked, total: a.totalStudents })}</div>
              </Card.Body>
            )}
          </Card>
        </Col>
        <Col lg={4}>
          <Card className="border-0 shadow-sm h-100" role="button" onClick={() => navigate('/fees')}>
            <Card.Header className="bg-white"><h5 className="mb-0">{t('Fees this month')}</h5></Card.Header>
            <Card.Body>
              <h3>{money(data?.finance.paid)}</h3>
              <div className="text-muted">{t('received')}</div>
              <div className="mt-2">{t('Still open')}: <strong>{money(data?.finance.outstanding)}</strong></div>
            </Card.Body>
          </Card>
        </Col>
        <Col lg={4}><CalendarWidget limit={3} /></Col>
      </Row>
      <BirthdayCard schoolId={user?.schoolId} />
      <div className="mb-4"><LeaveApprovals title={t('Leave of students')} service={leaveService.adminStudents} hideWhenEmpty /></div>
      <div className="mb-4"><LeaveApprovals title={t('Leave of teachers')} service={leaveService.adminTeachers} hideWhenEmpty /></div>
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <h5 className="mb-0">{t('nav.notifications')}</h5>
          <Button size="sm" variant="link" onClick={() => navigate('/notifications')}>{t('View all')}</Button>
        </Card.Header>
        {!data?.news.length ? <Empty icon="bi-bell">{t('No notifications')}</Empty> : (
          <ListGroup variant="flush">
            {data.news.map((n) => (
              <ListGroup.Item key={n.id}>
                <strong>{n.title}</strong>
                <div className="small">{n.message}</div>
                <div className="small text-muted">{formatDateTime(n.createdAt)}</div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Card>
    </Page>
  );
};
