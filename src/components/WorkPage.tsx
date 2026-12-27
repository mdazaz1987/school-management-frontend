import React, { useState } from 'react';
import { Alert, Button, Card, Col, Form, Modal, Row, Table } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { SchoolClass, Subject } from '../types';
import { classLabel, formatDate, readable } from '../utils/format';
import { Attachments, fileLabel } from './Attachments';
import { Empty, Page } from './Page';

export interface Question {
  id?: string;
  type: 'SCQ' | 'MCQ' | 'IMAGE';
  text: string;
  imageUrl?: string;
  options: string[];
  correctAnswers: number[];
  points: number;
}

export interface QuizConfig {
  timeLimitMinutes?: number | null;
  optional?: boolean;
  maxAttempts?: number | null;
  passingMarks?: number | null;
  showResultsImmediately?: boolean;
}

export interface WorkForm {
  id?: string;
  title: string;
  description: string;
  classId: string;
  subject: string;
  type: string;
  dueDate: string;
  maxMarks: string;
  attachments: string[];
  quizConfig: QuizConfig;
  questions: Question[];
}

/** Subjects a class can have work in: those linked to it. Without any, those for any class, unless an admin chose none. */
export function subjectsOf(cls: SchoolClass | undefined, subjects: Subject[]): Subject[] {
  if (!cls) return [];
  const listed = cls.subjects || [];
  const active = subjects.filter((s) => s.isActive);
  const linked = active.filter((s) => listed.includes(s.id) || listed.includes(s.name) || s.classIds?.includes(cls.id));
  return linked.length || cls.subjectsChosen ? linked : active.filter((s) => !s.classIds?.length);
}

interface WorkPageProps {
  title: string;
  addLabel: string;
  types: string[];
  emptyText: string;
  /** Study material has nothing to hand in. */
  material?: boolean;
  /** Extra part of the form, for quizzes. */
  extra?: (form: WorkForm, change: (part: Partial<WorkForm>) => void) => React.ReactNode;
}

/** Homework, study material and quizzes of a teacher: the same list and form, with small differences. */
export const WorkPage: React.FC<WorkPageProps> = ({ title, addLabel, types, emptyText, material, extra }) => {
  const { user } = useAuth();
  const { t } = useLang();
  const { today } = useSchool();
  const navigate = useNavigate();
  const [form, setForm] = useState<WorkForm | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [message, setMessage] = useState('');
  const [deleting, setDeleting] = useState<any>(null);

  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [classes, subjects, work] = await Promise.all([
      teacherService.getMyClasses(), subjectService.getAllSubjects(), teacherService.getMyAssignments(),
    ]);
    return {
      classes: classes as SchoolClass[],
      subjects: subjects.filter((s) => s.isActive),
      work: work.filter((a) => types.includes(a.type || 'HOMEWORK')).sort((a, b) => (b.dueDate || '').localeCompare(a.dueDate || '')),
    };
  }, [user?.id, types.join()]);

  const change = (part: Partial<WorkForm>) => setForm((f) => f && { ...f, ...part });

  const start = (a?: any) => {
    setFiles([]);
    setSaveError('');
    setForm({
      id: a?.id,
      title: a?.title || '',
      description: a?.description || '',
      classId: a?.classId || (data?.classes.length === 1 ? data.classes[0].id : ''),
      subject: a?.subject || '',
      type: a?.type || types[0],
      dueDate: a?.dueDate || '',
      maxMarks: a?.maxMarks ? String(a.maxMarks) : '',
      attachments: a?.attachments || [],
      quizConfig: a?.quizConfig || { maxAttempts: 1, showResultsImmediately: true },
      questions: a?.questions || [],
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setSaveError('');
    try {
      const { id, maxMarks, dueDate, quizConfig, questions, ...rest } = form;
      const points = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
      const payload = {
        ...rest,
        dueDate: dueDate || undefined,
        maxMarks: extra ? points : Number(maxMarks) || 0,
        ...(extra ? { quizConfig, questions } : {}),
      };
      const saved = id ? await teacherService.updateAssignment(id, payload) : await teacherService.createAssignment(payload);
      // The work itself is saved now: a failing upload must not create it a second time
      change({ id: saved.id });
      for (const file of files) await teacherService.uploadAssignmentAttachment(saved.id, file);
      setForm(null);
      setMessage(t(id ? 'Saved.' : 'Saved and shared with the class.'));
      reload();
    } catch (err) {
      setSaveError(errorText(err));
      reload();
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const { id } = deleting;
    setDeleting(null);
    try {
      await teacherService.deleteAssignment(id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  const cls = data?.classes.find((c) => c.id === form?.classId);
  const subjects = subjectsOf(cls, data?.subjects || []);
  const nameOf = (id: string) => classLabel(data?.classes.find((c) => c.id === id)) || '-';

  return (
    <Page
      title={title}
      actions={<Button disabled={!data?.classes.length} onClick={() => start()}><i className="bi bi-plus-lg me-2"></i>{addLabel}</Button>}
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading && !data}
    >
      {data?.classes.length === 0 && <Alert variant="info">{t('No class is assigned to you yet. Ask the school office.')}</Alert>}
      <Card className="border-0 shadow-sm">
        {!data?.work.length ? <Empty icon="bi-file-text">{emptyText}</Empty> : (
          <Table responsive hover className="mb-0 align-middle">
            <thead>
              <tr>
                <th>{t('Title')}</th><th>{t('Class')}</th><th>{t('Subject')}</th>
                {types.length > 1 && <th>{t('Type')}</th>}
                <th>{t(material ? 'Shared on' : 'Due date')}</th>
                {!material && <th>{t('Marks')}</th>}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.work.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.title}</strong>
                    {!!a.attachments?.length && <div className="small text-muted"><i className="bi bi-paperclip me-1"></i>{a.attachments.length}</div>}
                  </td>
                  <td>{nameOf(a.classId)}</td>
                  <td>{a.subject || '-'}</td>
                  {types.length > 1 && <td>{t(a.type === 'EXAM' ? 'Test' : readable(a.type))}</td>}
                  <td>{formatDate(material ? a.assignedDate : a.dueDate)}</td>
                  {!material && <td>{a.maxMarks || '-'}</td>}
                  <td className="text-end text-nowrap">
                    {!material && <Button size="sm" variant="outline-primary" className="me-2" onClick={() => navigate(`/teacher/grading?assignment=${a.id}`)}>{t('Handed in')}</Button>}
                    <Button size="sm" variant="outline-secondary" className="me-2" aria-label={t('Edit')} title={t('Edit')} onClick={() => start(a)}><i className="bi bi-pencil"></i></Button>
                    <Button size="sm" variant="outline-danger" aria-label={t('Delete')} title={t('Delete')} onClick={() => setDeleting(a)}><i className="bi bi-trash"></i></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal show={!!form} onHide={() => setForm(null)} size={extra ? 'xl' : 'lg'} backdrop="static">
        {form && (
          <Form onSubmit={save}>
            <Modal.Header closeButton><Modal.Title>{form.id ? t('Edit') : addLabel}</Modal.Title></Modal.Header>
            <Modal.Body>
              <Form.Group className="mb-3" controlId="workTitle">
                <Form.Label>{t('Title')}</Form.Label>
                <Form.Control required value={form.title} onChange={(e) => change({ title: e.target.value })} />
              </Form.Group>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3" controlId="workClass">
                    <Form.Label>{t('Class')}</Form.Label>
                    <Form.Select required disabled={!!form.id} value={form.classId} onChange={(e) => change({ classId: e.target.value, subject: '' })}>
                      <option value="">{t('Choose a class')}</option>
                      {data?.classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3" controlId="workSubject">
                    <Form.Label>{t('Subject')}</Form.Label>
                    {subjects.length > 0 ? (
                      <Form.Select required value={form.subject} onChange={(e) => change({ subject: e.target.value })}>
                        <option value="">{t('Choose a subject')}</option>
                        {form.subject && !subjects.some((s) => s.name === form.subject) && <option>{form.subject}</option>}
                        {subjects.map((s) => <option key={s.id}>{s.name}</option>)}
                      </Form.Select>
                    ) : (
                      <Form.Control required disabled={!form.classId} value={form.subject} onChange={(e) => change({ subject: e.target.value })} />
                    )}
                  </Form.Group>
                </Col>
                {types.length > 1 && (
                  <Col md={4}>
                    <Form.Group className="mb-3" controlId="workType">
                      <Form.Label>{t('Type')}</Form.Label>
                      <Form.Select value={form.type} onChange={(e) => change({ type: e.target.value })}>
                        {types.map((x) => <option key={x} value={x}>{t(x === 'EXAM' ? 'Test' : readable(x))}</option>)}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                )}
                {!material && (
                  <Col md={4}>
                    <Form.Group className="mb-3" controlId="workDue">
                      <Form.Label>{t('Due date')}</Form.Label>
                      <Form.Control type="date" required min={form.id ? undefined : today} value={form.dueDate} onChange={(e) => change({ dueDate: e.target.value })} />
                    </Form.Group>
                  </Col>
                )}
                {!material && !extra && (
                  <Col md={4}>
                    <Form.Group className="mb-3" controlId="workMarks">
                      <Form.Label>{t('Total marks')}</Form.Label>
                      <Form.Control type="number" required min={1} value={form.maxMarks} onChange={(e) => change({ maxMarks: e.target.value })} />
                    </Form.Group>
                  </Col>
                )}
              </Row>
              <Form.Group className="mb-3" controlId="workDescription">
                <Form.Label>{t('Description')}</Form.Label>
                <Form.Control as="textarea" rows={3} value={form.description} onChange={(e) => change({ description: e.target.value })} />
              </Form.Group>
              {extra?.(form, change)}
              <Form.Group controlId="workFiles">
                <Form.Label>{t('Add files')}</Form.Label>
                <Form.Control type="file" multiple onChange={(e) => setFiles(Array.from((e.target as HTMLInputElement).files || []))} />
              </Form.Group>
              {form.id && form.attachments.map((name) => (
                <div key={name} className="d-flex align-items-center gap-2 mt-1">
                  <Attachments files={[name]} load={(n) => teacherService.getAssignmentAttachmentBlob(form.id!, n)} />
                  <Button size="sm" variant="link" className="text-danger p-0" aria-label={`${t('Remove')} ${fileLabel(name)}`} onClick={() => change({ attachments: form.attachments.filter((x) => x !== name) })}>
                    <i className="bi bi-x-lg"></i>
                  </Button>
                </div>
              ))}
              {saveError && <Alert variant="danger" className="mt-3 mb-0">{saveError}</Alert>}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setForm(null)}>{t('Cancel')}</Button>
              <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save')}</Button>
            </Modal.Footer>
          </Form>
        )}
      </Modal>

      <Modal show={!!deleting} onHide={() => setDeleting(null)}>
        <Modal.Header closeButton><Modal.Title>{t('Delete "{name}"?', { name: deleting?.title || '' })}</Modal.Title></Modal.Header>
        <Modal.Body>{t(material ? 'This cannot be undone.' : 'What students handed in and their marks are deleted too. This cannot be undone.')}</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setDeleting(null)}>{t('Cancel')}</Button>
          <Button variant="danger" onClick={remove}>{t('Delete')}</Button>
        </Modal.Footer>
      </Modal>
    </Page>
  );
};
