import React from 'react';
import { Badge, Button, Card, ListGroup } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { conversationKey, messageService } from '../services/messageService';
import { notificationService } from '../services/notificationService';
import { isOn } from '../utils/features';
import { formatDateTime } from '../utils/format';

const SHOWN = 5;

/** What teachers and the office have written to the student: the conversations, and notices not read yet. */
export const MessagesCard: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const navigate = useNavigate();
  const chat = isOn(rules, 'messages');
  const { data, reload } = useLoad(async () => {
    const [conversations, notices] = await Promise.all([
      chat ? messageService.conversations().catch(() => []) : [],
      notificationService.getMyNotifications().catch(() => []),
    ]);
    return [
      ...conversations.filter((c) => c.lastText).map((c) => ({
        key: conversationKey(c), title: c.teacherName, text: c.lastText || '', at: c.lastAt || '', unread: c.unread,
        open: () => navigate(`/messages?with=${encodeURIComponent(conversationKey(c))}`),
      })),
      // Those the app writes by itself have no sender and stay under the bell
      ...notices.filter((n) => n.senderName && !n.isRead).map((n) => ({
        key: n.id, title: `${n.senderName}: ${n.title}`, text: n.message, at: n.createdAt || '', unread: 1,
        open: () => notificationService.markAsRead(n.id).then(reload).catch(() => undefined),
        notice: true,
      })),
    ].sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0) || b.at.localeCompare(a.at)).slice(0, SHOWN);
  }, [user?.id, chat]);
  if (!data?.length) return null;

  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <h5 className="mb-0">{t('Messages for you')}</h5>
        <Link to={chat ? '/messages' : '/notifications'} className="small">{t('View all')}</Link>
      </Card.Header>
      <ListGroup variant="flush">
        {data.map((m) => (
          <ListGroup.Item key={m.key} className="d-flex justify-content-between align-items-start gap-3">
            <div style={{ minWidth: 0 }}>
              <div className={m.unread ? 'fw-bold' : ''}>{m.title} {m.unread > 0 && <Badge bg="danger" pill>{t('New')}</Badge>}</div>
              <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.text}</div>
              <small className="text-muted">{formatDateTime(m.at)}</small>
            </div>
            <Button size="sm" variant="outline-primary" className="flex-shrink-0" onClick={m.open}>{t('notice' in m ? 'Mark as read' : 'Open')}</Button>
          </ListGroup.Item>
        ))}
      </ListGroup>
    </Card>
  );
};
