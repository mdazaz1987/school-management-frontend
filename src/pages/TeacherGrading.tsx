import React, { useState } from 'react';
import { Alert, Button, Card, Col, Form, Modal, Row } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { Attachments } from '../components/Attachments';
import { Empty, Loading, Page } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { teacherService } from '../services/teacherService';
import { classLabel, formatDate, formatDateTime, formatPercent } from '../utils/format';

export const TeacherGrading: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const [classId, setClassId] = useState('');
  const [grading, setGrading] = useState<any>(null);
  const [marks, setMarks] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const { data, loading, error } = useLoad(async () => {
    const [classes, assignments] = await Promise.all([teacherService.getMyClasses(), teacherService.getMyAssignments()]);
    return {
      classes,
      assignments: assignments.filter((a) => a.type !== 'PRESENTATION').sort((a, b) => (b.dueDate || '').localeCompare(a.dueDate || '')),
    };
  }, [user?.id]);
  const assignments = (data?.assignments || []).filter((a) => !classId || a.classId === classId);
  const selected = assignments.find((a) => a.id === params.get('assignment')) || assignments[0];
  const work = useLoad(async () => (selected ? teacherService.getAssignmentSubmissions(selected.id) : []), [selected?.id]);

  const open = (s: any) => {
    setGrading(s);
    setMarks(s.marksObtained != null ? String(s.marksObtained) : '');
    setFeedback(s.feedback || '');
    setSaveError('');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      await teacherService.gradeSubmission(grading.id, Number(marks), feedback);
      setGrading(null);
      work.reload();
    } catch (err) {
      setSaveError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const nameOf = (id: string) => classLabel(data?.classes.find((c) => c.id === id));

  return (
    <Page title={t('nav.grading')} error={error} loading={loading}>
      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-3">
            <Col md={4}>
              <Form.Group controlId="gradingClass">
                <Form.Label>{t('Class')}</Form.Label>
                <Form.Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">{t('All classes')}</option>
                  {data?.classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={8}>
              <Form.Group controlId="gradingWork">
                <Form.Label>{t('Homework, quiz or test')}</Form.Label>
                <Form.Select value={selected?.id || ''} onChange={(e) => setParams({ assignment: e.target.value }, { replace: true })}>
                  {assignments.length === 0 && <option value="">{t('Nothing here')}</option>}
                  {assignments.map((a) => <option key={a.id} value={a.id}>{[a.title, a.subject, nameOf(a.classId), formatDate(a.dueDate)].filter(Boolean).join(' • ')}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      {work.error && <Alert variant="danger">{work.error}</Alert>}
      <Card className="border-0 shadow-sm">
        {work.loading ? <Loading /> : !work.data?.length ? <Empty>{t('Nothing handed in yet')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Roll number')}</th><th data-title>{t('Name')}</th><th>{t('Handed in on')}</th><th>{t('Status')}</th><th>{t('Marks')}</th><th>{t('Grade')}</th><th></th></tr></thead>
            <tbody>
              {work.data.map((s) => (
                <tr key={s.id}>
                  <td>{s.rollNo || '-'}</td>
                  <td>{s.studentName}</td>
                  <td>{formatDateTime(s.submittedAt)}</td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>{s.marksObtained ?? '-'} / {s.maxMarks || '-'} {s.percentage != null && <span className="small text-muted">({formatPercent(s.percentage)})</span>}</td>
                  <td>{s.grade || '-'}</td>
                  <td className="text-end">
                    <Button size="sm" variant={s.status === 'GRADED' ? 'outline-primary' : 'primary'} onClick={() => open(s)}>{t(s.status === 'GRADED' ? 'View' : 'Give marks')}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>

      <Modal show={!!grading} onHide={() => setGrading(null)}>
        {grading && (
          <Form onSubmit={save}>
            <Modal.Header closeButton><Modal.Title>{grading.studentName}</Modal.Title></Modal.Header>
            <Modal.Body>
              {saveError && <Alert variant="danger">{saveError}</Alert>}
              {grading.content && <p style={{ whiteSpace: 'pre-wrap' }}>{grading.content}</p>}
              <Attachments files={grading.attachments} load={(name) => teacherService.getSubmissionAttachmentBlob(selected.id, grading.id, name)} />
              {grading.autoGraded && <Alert variant="info" className="mt-2">{t('Marked automatically. You can change the marks.')}</Alert>}
              <Form.Group className="my-3" controlId="marks">
                <Form.Label>{t('Marks')}{grading.maxMarks ? ` / ${grading.maxMarks}` : ''}</Form.Label>
                <Form.Control type="number" required min={0} max={grading.maxMarks || undefined} step={1} value={marks} onChange={(e) => setMarks(e.target.value)} />
              </Form.Group>
              <Form.Group controlId="feedback">
                <Form.Label>{t('Feedback')}</Form.Label>
                <Form.Control as="textarea" rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setGrading(null)}>{t('Cancel')}</Button>
              <Button type="submit" disabled={saving || marks === ''}>{t('Save')}</Button>
            </Modal.Footer>
          </Form>
        )}
      </Modal>
    </Page>
  );
};
