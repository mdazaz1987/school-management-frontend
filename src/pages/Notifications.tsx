import React, { useState } from 'react';
import { Badge, Button, Card, Col, Form, ListGroup, Nav, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TYPE_ICONS, useOpenLink } from '../components/NotificationBell';
import { Empty, Page } from '../components/Page';
import { Pager } from '../components/Pager';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { notificationService } from '../services/notificationService';
import { Notification } from '../types';
import { formatDateTime, readable } from '../utils/format';

const PAGE_SIZE = 20;
const COLORS: Record<string, string> = { URGENT: 'danger', HIGH: 'warning' };

export const Notifications: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const openLink = useOpenLink();
  const staff = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'TEACHER');
  const [tab, setTab] = useState('mine');
  const [type, setType] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [deleting, setDeleting] = useState<Notification | null>(null);
  const sent = tab === 'sent';
  const { data, loading, error, setError, reload } = useLoad(
    () => (sent ? notificationService.getSent() : notificationService.getMyNotifications()), [sent, user?.schoolId]);

  const list = (data || []).filter((n) => !type || n.type === type).filter((n) => sent || !unreadOnly || !n.isRead);
  const run = (action: () => Promise<any>) => async () => {
    try {
      await action();
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  const open = (n: Notification) => {
    if (!sent && !n.isRead) notificationService.markAsRead(n.id).catch(() => undefined);
    openLink(n.link);
  };

  return (
    <Page
      title={t('nav.notifications')}
      actions={
        <>
          {!sent && data?.some((n) => !n.isRead) && <Button variant="outline-primary" onClick={run(notificationService.markAllAsRead)}>{t('Mark all as read')}</Button>}
          {staff && <Button onClick={() => navigate('/notifications/create')}><i className="bi bi-megaphone me-2"></i>{t('Write a message')}</Button>}
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      {staff && (
        <Nav variant="tabs" className="mb-3" activeKey={tab} onSelect={(k) => { setTab(k || 'mine'); setPage(0); }}>
          <Nav.Item><Nav.Link eventKey="mine">{t('Received')}</Nav.Link></Nav.Item>
          <Nav.Item><Nav.Link eventKey="sent">{t('Sent')}</Nav.Link></Nav.Item>
        </Nav>
      )}
      <Row className="g-2 mb-3 align-items-center">
        <Col md={4}>
          <Form.Select aria-label={t('Type')} value={type} onChange={(e) => { setType(e.target.value); setPage(0); }}>
            <option value="">{t('All')}</option>
            {Object.keys(TYPE_ICONS).map((x) => <option key={x} value={x}>{t(readable(x))}</option>)}
          </Form.Select>
        </Col>
        {!sent && <Col><Form.Check id="unread-only" type="switch" label={t('Unread only')} checked={unreadOnly} onChange={(e) => { setUnreadOnly(e.target.checked); setPage(0); }} /></Col>}
      </Row>
      <Card className="border-0 shadow-sm">
        {list.length === 0 ? <Empty icon="bi-bell">{t('No notifications')}</Empty> : (
          <ListGroup variant="flush">
            {list.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((n) => (
              <ListGroup.Item key={n.id} className="d-flex gap-3">
                <i className={`bi ${TYPE_ICONS[n.type] || 'bi-info-circle'} fs-4 text-primary`}></i>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                  <div className={sent || n.isRead ? '' : 'fw-bold'}>
                    {n.title} {COLORS[n.priority] && <Badge bg={COLORS[n.priority]}>{t(readable(n.priority))}</Badge>}
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{n.message}</div>
                  <small className="text-muted">{[formatDateTime(n.createdAt), n.senderName].filter(Boolean).join(' • ')}</small>
                </div>
                <div className="d-flex flex-column flex-md-row align-items-end align-items-md-start gap-2">
                  {n.link && <Button size="sm" variant="outline-primary" onClick={() => open(n)}>{t('Open')}</Button>}
                  {!sent && (
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      className="text-nowrap"
                      onClick={run(() => (n.isRead ? notificationService.markAsUnread(n.id) : notificationService.markAsRead(n.id)))}
                    >
                      {t(n.isRead ? 'Mark as unread' : 'Mark as read')}
                    </Button>
                  )}
                  {sent && <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(n)}><i className="bi bi-trash"></i></Button>}
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
        <Pager page={page} pages={Math.ceil(list.length / PAGE_SIZE)} onChange={setPage} />
      </Card>
      <ConfirmDialog
        show={!!deleting}
        title={t('Delete "{name}"?', { name: deleting?.title || '' })}
        confirm={t('Delete')}
        onHide={() => setDeleting(null)}
        onConfirm={run(async () => {
          const id = deleting!.id;
          setDeleting(null);
          await notificationService.deleteNotification(id);
        })}
      >
        {t('It disappears for everyone who received it.')}
      </ConfirmDialog>
    </Page>
  );
};
