import React, { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, ListGroup, Row } from 'react-bootstrap';
import { Empty, Loading, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { ChatMessage, Conversation, messageService } from '../services/messageService';
import { formatDateTime } from '../utils/format';

const REFRESH_MS = 15000;
const keyOf = (c: Conversation) => `${c.studentId}:${c.teacherUserId}`;

const Chat: React.FC<{ with: Conversation; onChanged: () => void }> = ({ with: c, onChanged }) => {
  const { t } = useLang();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const { studentId, teacherUserId } = c;
  const count = messages?.length || 0;

  useEffect(() => {
    let current = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const found = await messageService.read({ studentId, teacherUserId });
        if (current) setMessages(found);
      } catch (e) {
        if (current) setError(errorText(e));
      }
    };
    load();
    const id = window.setInterval(load, REFRESH_MS);
    return () => {
      current = false;
      window.clearInterval(id);
    };
  }, [studentId, teacherUserId]);

  // Opening it has marked everything as read
  useEffect(() => {
    if (!count) return;
    end.current?.scrollIntoView({ block: 'nearest' });
    onChanged();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const sent = await messageService.send(c, text);
      setMessages((all) => [...(all || []), sent]);
      setText('');
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Header className="bg-white">
        <strong>{c.asTeacher ? t('Parents of {name}', { name: c.studentName }) : c.teacherName}</strong>
        <div className="small text-muted">{[t('About {name}', { name: c.studentName }), c.className].filter(Boolean).join(' • ')}</div>
      </Card.Header>
      <Card.Body className="chat">
        {!messages && !error && <Loading />}
        {messages?.length === 0 && <p className="text-muted text-center">{t('No messages yet. All parents of the student and this teacher can read what is written here.')}</p>}
        {messages?.map((m) => {
          const mine = m.fromTeacher === c.asTeacher;
          return (
            <div key={m.id} className={`d-flex mb-2 ${mine ? 'justify-content-end' : ''}`}>
              <div className={`chat-bubble rounded p-2 ${mine ? 'bg-primary text-white' : 'bg-body-secondary'}`}>
                {m.text}
                <div className="small opacity-75">{m.fromName} • {formatDateTime(m.at)}{mine && m.readAt && ` • ${t('Read')}`}</div>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </Card.Body>
      <Card.Footer className="bg-white">
        {error && <Alert variant="danger" className="py-2">{error}</Alert>}
        {c.canWrite ? (
          <Form onSubmit={send} className="d-flex gap-2">
            <Form.Control as="textarea" rows={2} maxLength={2000} aria-label={t('Message')} placeholder={t('Write a message')} value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" disabled={busy || !text.trim()} aria-label={t('Send')} title={t('Send')}><i className="bi bi-send"></i></Button>
          </Form>
        ) : <span className="text-muted">{t('You can read this conversation, but no longer write in it.')}</span>}
      </Card.Footer>
    </Card>
  );
};

/** Parents and the teachers of their children write to each other. */
export const Messages: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const { data, loading, error, reload } = useLoad(() => messageService.conversations(), [user?.id]);
  const [chosen, setChosen] = useState('');
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const list = (data || []).filter((c) => !q || `${c.studentName} ${c.className || ''} ${c.asTeacher ? '' : c.teacherName}`.toLowerCase().includes(q));
  const current = data?.find((c) => keyOf(c) === chosen);
  return (
    <Page title={t('Messages')} error={error} loading={loading && !data}>
      {rules && !rules.parentMessagesEnabled && <Alert variant="info">{t('The school has switched messages off.')}</Alert>}
      {data?.length === 0 ? <Empty icon="bi-chat-dots">{t('There is nobody to write to yet')}</Empty> : (
        <Row className="g-3">
          <Col md={4} className={current ? 'd-none d-md-block' : ''}>
            {(data?.length || 0) > 8 && <Form.Control type="search" className="mb-2" aria-label={t('Search')} placeholder={t('Search')} value={search} onChange={(e) => setSearch(e.target.value)} />}
            <ListGroup style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              {list.map((c) => (
                <ListGroup.Item key={keyOf(c)} action active={keyOf(c) === chosen} onClick={() => setChosen(keyOf(c))}>
                  <div className="d-flex justify-content-between">
                    <strong>{c.asTeacher ? c.studentName : c.teacherName}</strong>
                    {c.unread > 0 && <Badge bg="danger" pill>{c.unread}</Badge>}
                  </div>
                  <div className="small opacity-75">{c.asTeacher ? c.className : t('About {name}', { name: c.studentName })}</div>
                  {c.lastText && <div className="small text-truncate">{c.lastText}</div>}
                </ListGroup.Item>
              ))}
            </ListGroup>
          </Col>
          <Col md={8}>
            {current ? (
              <>
                <Button variant="link" className="d-md-none p-0 mb-2" onClick={() => setChosen('')}><i className="bi bi-chevron-left me-1"></i>{t('Back')}</Button>
                <Chat key={chosen} with={current} onChanged={reload} />
              </>
            ) : <div className="d-none d-md-block"><Empty icon="bi-chat-dots">{t('Choose a conversation')}</Empty></div>}
          </Col>
        </Row>
      )}
    </Page>
  );
};
