import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Modal, Nav } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { Attachments, fileLabel } from '../components/Attachments';
import { Empty, Page } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { studentService } from '../services/studentService';
import { daysUntil, formatDate, formatDateTime } from '../utils/format';

type Tab = 'open' | 'submitted' | 'graded';
interface Work {
  id: string;
  assignment: any;
  submission?: any;
  tab: Tab;
}

export const StudentAssignments: React.FC = () => {
  const { user } = useAuth();
  const { rules } = useSchool();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>('open');
  const [selected, setSelected] = useState<Work | null>(null);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [message, setMessage] = useState('');

  const { data, loading, error, reload } = useLoad(async () => {
    const me = await studentService.getMe();
    const [assignments, submissions] = await Promise.all([studentService.getAssignments(me.id), studentService.getSubmissions(me.id)]);
    const work: Work[] = assignments
      // Study material and quizzes have their own pages
      .filter((a) => !['PRESENTATION', 'QUIZ', 'EXAM'].includes(a.type))
      .map((a) => {
        const submission = submissions.filter((s) => s.assignmentId === a.id).pop();
        return { id: a.id, assignment: a, submission, tab: !submission ? 'open' : submission.status === 'GRADED' ? 'graded' : 'submitted' };
      });
    return { studentId: me.id, work };
  }, [user?.id]);

  const open = (w: Work) => {
    setSelected(w);
    setText(w.submission?.content || '');
    setFiles([]);
    setSaveError('');
  };

  // The dashboard links straight to one piece of work
  const wanted = params.get('open');
  useEffect(() => {
    const w = wanted && data?.work.find((x) => x.id === wanted);
    if (w) {
      open(w);
      setParams({}, { replace: true });
    }
  }, [wanted, data, setParams]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !data) return;
    setSaving(true);
    setSaveError('');
    try {
      await studentService.submitAssignment(data.studentId, selected.id, text, files);
      setSelected(null);
      setMessage(t('Your work has been handed in.'));
      reload();
    } catch (err) {
      setSaveError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const count = (x: Tab) => data?.work.filter((w) => w.tab === x).length || 0;
  const shown = (data?.work.filter((w) => w.tab === tab) || []).sort((a, b) => (a.assignment.dueDate || '').localeCompare(b.assignment.dueDate || ''));
  const a = selected?.assignment;
  const hadFiles: string[] = selected?.submission?.attachments || [];

  return (
    <Page title={t('My Assignments')} error={error} loading={loading} success={message} onCloseSuccess={() => setMessage('')}>
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white">
          <Nav variant="tabs" activeKey={tab} onSelect={(k) => setTab(k as Tab)} className="card-header-tabs">
            <Nav.Item><Nav.Link eventKey="open">{t('To do')} ({count('open')})</Nav.Link></Nav.Item>
            <Nav.Item><Nav.Link eventKey="submitted">{t('Submitted')} ({count('submitted')})</Nav.Link></Nav.Item>
            <Nav.Item><Nav.Link eventKey="graded">{t('Graded')} ({count('graded')})</Nav.Link></Nav.Item>
          </Nav>
        </Card.Header>
        {shown.length === 0 ? (
          <Empty icon="bi-file-text">{t('Nothing here')}</Empty>
        ) : (
          <ListTable>
            <thead>
              <tr>
                <th>{t('Title')}</th>
                <th>{t('Subject')}</th>
                <th>{t('Due date')}</th>
                <th>{t('Marks')}</th>
                <th>{t('Status')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((w) => {
                const left = daysUntil(w.assignment.dueDate, rules?.timezone);
                const overdue = w.tab === 'open' && left !== null && left < 0;
                return (
                  <tr key={w.id}>
                    <td><strong>{w.assignment.title}</strong></td>
                    <td>{w.assignment.subject || '-'}</td>
                    <td className={overdue ? 'text-danger' : ''}>{formatDate(w.assignment.dueDate)}</td>
                    <td>{w.submission?.marksObtained ?? '-'} / {w.assignment.maxMarks || '-'}</td>
                    <td><StatusBadge status={w.submission?.status || (overdue ? 'OVERDUE' : 'PENDING')} /></td>
                    <td className="text-end">
                      <Button size="sm" variant={w.tab === 'open' ? 'primary' : 'outline-primary'} onClick={() => open(w)}>
                        {t(w.tab === 'open' ? 'Hand in' : 'View')}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </ListTable>
        )}
      </Card>

      <Modal show={!!selected} onHide={() => setSelected(null)} size="lg">
        {selected && (
          <Form onSubmit={submit}>
            <Modal.Header closeButton><Modal.Title>{a.title}</Modal.Title></Modal.Header>
            <Modal.Body>
              {saveError && <Alert variant="danger">{saveError}</Alert>}
              <p className="text-muted">
                {[a.subject, `${t('Due date')}: ${formatDate(a.dueDate)}`, a.maxMarks ? `${t('Marks')}: ${a.maxMarks}` : ''].filter(Boolean).join(' • ')}
              </p>
              {a.description && <p style={{ whiteSpace: 'pre-wrap' }}>{a.description}</p>}
              {a.instructions && <p style={{ whiteSpace: 'pre-wrap' }}>{a.instructions}</p>}
              <Attachments files={a.attachments} load={(name) => studentService.getAssignmentAttachmentBlob(a.id, name)} />
              <hr />
              {selected.tab === 'graded' ? (
                <>
                  <p><strong>{t('Marks')}:</strong> {selected.submission.marksObtained ?? '-'} / {a.maxMarks}</p>
                  {selected.submission.feedback && <p><strong>{t('Feedback')}:</strong> {selected.submission.feedback}</p>}
                  {selected.submission.content && <p style={{ whiteSpace: 'pre-wrap' }}><strong>{t('Your answer')}:</strong> {selected.submission.content}</p>}
                </>
              ) : (
                <>
                  {selected.submission && <p className="text-muted small">{t('Handed in on')} {formatDateTime(selected.submission.submittedAt)}</p>}
                  <Form.Group className="mb-3" controlId="answer">
                    <Form.Label>{t('Your answer')}</Form.Label>
                    <Form.Control as="textarea" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
                  </Form.Group>
                  <Form.Group controlId="files">
                    <Form.Label>{t('Add files')}</Form.Label>
                    <Form.Control type="file" multiple onChange={(e) => setFiles(Array.from((e.target as HTMLInputElement).files || []))} />
                    {files.length > 0 && <Form.Text>{files.map((f) => fileLabel(f.name)).join(', ')}</Form.Text>}
                  </Form.Group>
                </>
              )}
              {hadFiles.length > 0 && (
                <div className="mt-3">
                  <strong>{t('Files you handed in')}</strong>
                  <Attachments files={hadFiles} load={(name) => studentService.getSubmissionAttachmentBlob(a.id, selected.submission.id, name)} />
                </div>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setSelected(null)}>{t('Close')}</Button>
              {selected.tab !== 'graded' && (
                <Button type="submit" disabled={saving || (!text.trim() && files.length === 0 && hadFiles.length === 0)}>
                  {t(selected.submission ? 'Hand in again' : 'Hand in')}
                </Button>
              )}
            </Modal.Footer>
          </Form>
        )}
      </Modal>
    </Page>
  );
};
