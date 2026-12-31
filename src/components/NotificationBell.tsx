import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Dropdown, ListGroup } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { NOTIFICATIONS_CHANGED, notificationService } from '../services/notificationService';
import { Notification } from '../types';
import { formatDateTime } from '../utils/format';
import { groupNotices, NoticeGroup } from '../utils/notices';
import { GroupCount, useNoticeText } from './NoticeRows';

export const TYPE_ICONS: Record<Notification['type'], string> = {
  ASSIGNMENT: 'bi-journal-text',
  EXAM: 'bi-clipboard-check',
  FEE: 'bi-cash-coin',
  ATTENDANCE: 'bi-calendar-check',
  EVENT: 'bi-calendar-event',
  HOLIDAY: 'bi-sun',
  RESULT: 'bi-award',
  EMERGENCY: 'bi-exclamation-triangle',
  ANNOUNCEMENT: 'bi-megaphone',
  GENERAL: 'bi-info-circle',
};

/** Opens what a message points to: a page of the app here, any other address in a new tab. */
export function useOpenLink() {
  const navigate = useNavigate();
  return (link?: string) => {
    if (!link) return;
    if (/^\/(?!\/)/.test(link)) navigate(link);
    else if (/^https?:\/\//i.test(link)) window.open(link, '_blank', 'noopener');
  };
}

export const NotificationBell: React.FC = () => {
  const { t } = useLang();
  const text = useNoticeText();
  const navigate = useNavigate();
  const openLink = useOpenLink();
  const [show, setShow] = useState(false);
  const [recent, setRecent] = useState<NoticeGroup[] | null>(null);
  const [unread, setUnread] = useState(0);
  const counted = useRef(0);

  const count = useCallback(() => {
    // A failed check shows nothing: the page itself says when the server cannot be reached
    notificationService.getUnreadCount().then(async (all) => {
      if (all === counted.current) return;
      // Homework of one day counts once, as it is one line in the list
      setUnread(all > 1 ? groupNotices((await notificationService.getMyNotifications()).filter((n) => !n.isRead)).length : all);
      counted.current = all;
    }).catch(() => undefined);
  }, []);
  useEffect(() => {
    count();
    const id = window.setInterval(count, 60000);
    window.addEventListener(NOTIFICATIONS_CHANGED, count);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(NOTIFICATIONS_CHANGED, count);
    };
  }, [count]);

  const toggle = (open: boolean) => {
    setShow(open);
    if (open) notificationService.getMyNotifications().then((list) => setRecent(groupNotices(list).slice(0, 10))).catch(() => setRecent([]));
  };
  const open = (group: NoticeGroup) => {
    const n = group.first;
    setShow(false);
    if (!n.isRead) Promise.all(group.all.map((one) => notificationService.markAsRead(one.id))).catch(() => undefined);
    if (n.link) openLink(n.link);
    else navigate('/notifications');
  };

  return (
    <Dropdown show={show} onToggle={toggle} align="end">
      <Dropdown.Toggle variant="link" className="bell position-relative p-2 text-white text-decoration-none" aria-label={t('nav.notifications')}>
        <i className="bi bi-bell fs-5"></i>
        {unread > 0 && <Badge bg="danger" pill className="bell-count">{unread > 99 ? '99+' : unread}</Badge>}
      </Dropdown.Toggle>
      <Dropdown.Menu style={{ width: 350, maxWidth: '95vw', maxHeight: 500, overflowY: 'auto' }}>
        <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
          <h6 className="mb-0">{t('nav.notifications')}</h6>
          {unread > 0 && (
            <button
              type="button"
              className="btn btn-link btn-sm p-0"
              onClick={() => notificationService.markAllAsRead().then(() => setRecent((r) => r && r.map((g) => ({ ...g, first: { ...g.first, isRead: true } })))).catch(() => undefined)}
            >
              {t('Mark all as read')}
            </button>
          )}
        </div>
        {!recent?.length ? <p className="text-center text-muted py-4 mb-0">{t(recent ? 'No notifications' : 'Loading...')}</p> : (
          <ListGroup variant="flush">
            {recent.map((group) => ({ group, n: group.first })).map(({ group, n }) => (
              <ListGroup.Item key={n.id} action onClick={() => open(group)} className="d-flex">
                <i className={`bi ${TYPE_ICONS[n.type] || 'bi-info-circle'} text-primary me-2`}></i>
                <span className="flex-grow-1" style={{ minWidth: 0 }}>
                  <span className={`d-block ${n.isRead ? '' : 'fw-bold'}`}>{text(n).title}<GroupCount group={group} /></span>
                  <small className="d-block text-muted text-truncate">{text(n).message}</small>
                  <small className="text-muted">{formatDateTime(n.createdAt)}</small>
                </span>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
        <Dropdown.Divider />
        <Dropdown.Item className="text-center text-primary" onClick={() => navigate('/notifications')}>{t('View all')}</Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
};
