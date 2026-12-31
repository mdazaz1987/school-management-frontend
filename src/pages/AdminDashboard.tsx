import React from 'react';
import { Button, Card, ListGroup } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { BirthdayCard } from '../components/BirthdayCard';
import { CalendarWidget } from '../components/CalendarWidget';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { Empty, Page } from '../components/Page';
import { SchoolYearReminder } from '../components/SchoolYearReminder';
import { SchoolNumbers } from '../components/SchoolNumbers';
import { WaitingCard } from '../components/WaitingCard';
import { GroupCount, NoticeTexts, useNoticeText } from '../components/NoticeRows';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { leaveService } from '../services/leaveService';
import { notificationService } from '../services/notificationService';
import { BackupWarning } from './settings/BackupSettings';
import { formatDateTime } from '../utils/format';
import { groupNotices } from '../utils/notices';

export const AdminDashboard: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const text = useNoticeText();
  const { school } = useSchool();
  const navigate = useNavigate();
  const { data: news, loading, error } = useLoad(async () => groupNotices(await notificationService.getMyNotifications()).slice(0, 5), [user?.schoolId]);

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
      <SchoolYearReminder schoolId={user?.schoolId} />
      <WaitingCard />
      <SchoolNumbers><CalendarWidget limit={3} /></SchoolNumbers>
      <BirthdayCard schoolId={user?.schoolId} />
      <div className="mb-4"><LeaveApprovals title={t('Leave of students')} service={leaveService.adminStudents} hideWhenEmpty /></div>
      <div className="mb-4"><LeaveApprovals title={t('Leave of teachers')} service={leaveService.adminTeachers} hideWhenEmpty /></div>
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <h5 className="mb-0">{t('nav.notifications')}</h5>
          <Button size="sm" variant="link" onClick={() => navigate('/notifications')}>{t('View all')}</Button>
        </Card.Header>
        {!news?.length ? <Empty icon="bi-bell">{t('No notifications')}</Empty> : (
          <ListGroup variant="flush">
            {news.map((group) => ({ group, n: group.first })).map(({ group, n }) => (
              <ListGroup.Item key={n.id}>
                <strong>{text(n).title}<GroupCount group={group} /></strong>
                <div className="small"><NoticeTexts group={group} /></div>
                <div className="small text-muted">{formatDateTime(n.createdAt)}</div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Card>
    </Page>
  );
};
