import React from 'react';
import { Badge, Button, Card, Col, ListGroup, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarWidget } from '../components/CalendarWidget';
import { HomeworkCard } from '../components/HomeworkCard';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { Empty, Page } from '../components/Page';
import { GroupCount, NoticeTexts, useNoticeText } from '../components/NoticeRows';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { leaveService } from '../services/leaveService';
import { notificationService } from '../services/notificationService';
import { parentService } from '../services/parentService';
import { isOn } from '../utils/features';
import { formatDateTime, formatPercent } from '../utils/format';
import { groupNotices } from '../utils/notices';

export const ParentDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const text = useNoticeText();
  const { money, rules } = useSchool();
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(async () => {
    const [dashboard, news, children] = await Promise.all([
      parentService.getDashboard(),
      notificationService.getMyNotifications().catch(() => []),
      parentService.getMyChildren().catch(() => []),
    ]);
    return { dashboard, news, classOf: new Map(children.map((c) => [c.id, c.classId])) };
  }, [user?.id]);

  const fact = (label: string, value: React.ReactNode, path: string, warn = false) => (
    <Col xs={6}>
      <Link to={path} className="text-decoration-none text-reset d-block p-2 rounded bg-light">
        <div className="small text-muted">{label}</div>
        <strong className={warn ? 'text-danger' : ''}>{value}</strong>
      </Link>
    </Col>
  );

  return (
    <Page title={t('Welcome, {name}', { name: user?.firstName || '' })} error={error} loading={loading}>
      <LeaveApprovals title={t('Leave requests waiting for you')} service={leaveService.parent} hideWhenEmpty />
      {data && data.dashboard.children.length === 0 && (
        <Card className="border-0 shadow-sm mb-4"><Empty icon="bi-people">{t('No child is linked to your account. Ask the school office to link it.')}</Empty></Card>
      )}
      <Row className="g-3 mb-4">
        {data?.dashboard.children.map((c) => (
          <Col lg={6} key={c.studentId}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body>
                <div className="d-flex justify-content-between mb-3">
                  <div>
                    <h5 className="mb-0">{c.studentName}</h5>
                    <span className="text-muted">{c.className}</span>
                  </div>
                  <Button size="sm" variant="outline-primary" className="align-self-start" onClick={() => navigate(`/parent/leave?child=${c.studentId}`)}>{t('Leave')}</Button>
                </div>
                <Row className="g-2">
                  {fact(t('Attendance'), formatPercent(c.attendancePercentage), `/parent/attendance?child=${c.studentId}`,
                    c.attendancePercentage != null && !!rules && c.attendancePercentage < rules.minAttendancePercentage)}
                  {fact(t('Average in exams'), formatPercent(c.averageGrade), `/parent/performance?child=${c.studentId}`)}
                  {fact(t('Fees to pay'), money(c.pendingFees), `/parent/fees?child=${c.studentId}`, (c.pendingFees || 0) > 0)}
                  {fact(t('Work to hand in'), c.pendingAssignments, `/parent/performance?child=${c.studentId}`)}
                </Row>
                <div className="d-flex flex-wrap gap-3 small mt-3">
                  {!!c.upcomingExams && <Link to={`/parent/performance?child=${c.studentId}&tab=upcoming`}><i className="bi bi-clipboard-check me-1"></i>{t('Upcoming exams')}: {c.upcomingExams}</Link>}
                  <Link to={`/parent/timetable?child=${c.studentId}`}><i className="bi bi-calendar3 me-1"></i>{t('nav.timetable')}</Link>
                  {isOn(rules, 'diary') && <Link to={`/parent/diary?child=${c.studentId}`}><i className="bi bi-journal-text me-1"></i>{t('Class diary')}</Link>}
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
      {data?.dashboard.children.map((c) => (
        <HomeworkCard key={c.studentId} classId={data.classOf.get(c.studentId)} to={`/parent/diary?child=${c.studentId}`} title={data.dashboard.children.length > 1 ? c.studentName : undefined} />
      ))}
      <Row className="g-3">
        <Col lg={7}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <h5 className="mb-0">{t('nav.notifications')}</h5>
              <Link to="/notifications" className="small">{t('View all')}</Link>
            </Card.Header>
            {!data?.news.length ? <Empty icon="bi-bell">{t('No notifications')}</Empty> : (
              <ListGroup variant="flush">
                {groupNotices(data.news).slice(0, 5).map((group) => ({ group, n: group.first })).map(({ group, n }) => (
                  <ListGroup.Item key={n.id}>
                    <div className="d-flex justify-content-between">
                      <strong>{text(n).title}<GroupCount group={group} /></strong>
                      {!n.isRead && <Badge bg="primary" className="align-self-start">{t('New')}</Badge>}
                    </div>
                    <div className="small"><NoticeTexts group={group} /></div>
                    <div className="small text-muted">{formatDateTime(n.createdAt)}</div>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            )}
          </Card>
        </Col>
        <Col lg={5}><CalendarWidget /></Col>
      </Row>
    </Page>
  );
};
