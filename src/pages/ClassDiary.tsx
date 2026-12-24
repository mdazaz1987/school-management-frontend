import React, { useState } from 'react';
import { Alert, Button, Form, Modal, Row } from 'react-bootstrap';
import { ChildPage } from '../components/ChildPage';
import { useClassPicker } from '../components/ClassPicker';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DiaryView } from '../components/DiaryView';
import { useFields } from '../components/Fields';
import { OwnPage } from '../components/OwnPage';
import { Empty, Page } from '../components/Page';
import { subjectsOf } from '../components/WorkPage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { DiaryEntry, diaryService } from '../services/diaryService';
import { subjectService } from '../services/subjectService';
import { SchoolClass } from '../types';
import { classLabel } from '../utils/format';

const EntryDialog: React.FC<{ entry: Partial<DiaryEntry>; cls?: SchoolClass; onHide: () => void; onSaved: () => void }> = ({ entry, cls, onHide, onSaved }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const [form, setForm] = useState(entry);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: subjects } = useLoad(() => subjectService.getAllSubjects(), []);
  const { input, select } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await diaryService.save(form);
      onSaved();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Modal show onHide={onHide} size="lg">
      <Form onSubmit={submit}>
        <Modal.Header closeButton><Modal.Title>{t('Class diary')} {classLabel(cls)}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Row>
            {input('date', 'Date', { type: 'date', max: today, required: true })}
            {select('subject', 'Subject', subjectsOf(cls, (subjects || []).filter((s) => s.isActive)).map((s) => s.name), { empty: 'For the whole class' })}
            {input('taught', 'Taught today', { md: 12, rows: 2 })}
            {input('homework', 'Homework', { md: 12, rows: 2 })}
            {input('note', 'Note', { md: 12, rows: 2, hint: 'For example what to bring tomorrow. Students and parents of the class see it.' })}
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={busy || !(form.taught || form.homework || form.note)?.trim()}>{t('Save')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

/** Teachers write for the classes they teach; the office can read and change everything. */
export const ClassDiary: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { today } = useSchool();
  const { office, classId, current, picker, loading, error } = useClassPicker();
  const [editing, setEditing] = useState<Partial<DiaryEntry> | null>(null);
  const [deleting, setDeleting] = useState<DiaryEntry | null>(null);
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState('');

  const remove = async () => {
    try {
      await diaryService.remove(deleting!.id);
      setVersion((v) => v + 1);
    } catch (e) {
      setFailed(errorText(e));
    }
    setDeleting(null);
  };

  return (
    <Page
      title={t('Class diary')}
      actions={classId && <>{picker}<Button className="text-nowrap" onClick={() => setEditing({ classId, date: today })}><i className="bi bi-plus-lg me-2"></i>{t('Write')}</Button></>}
      error={error || failed}
      onCloseError={() => setFailed('')}
      loading={loading}
    >
      {!classId ? <Empty icon="bi-door-open">{t(office ? 'Create a class first' : 'No class is assigned to you yet. Ask the school office.')}</Empty> : (
        <DiaryView
          classId={classId}
          version={version}
          buttons={(entry) => (office || entry.authorUserId === user?.id) && (
            <>
              <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => setEditing(entry)}><i className="bi bi-pencil"></i></Button>
              <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(entry)}><i className="bi bi-trash"></i></Button>
            </>
          )}
        />
      )}
      {editing && <EntryDialog entry={editing} cls={current} onHide={() => setEditing(null)} onSaved={() => { setEditing(null); setVersion((v) => v + 1); }} />}
      <ConfirmDialog show={!!deleting} title={t('Delete this entry?')} confirm={t('Delete')} onHide={() => setDeleting(null)} onConfirm={remove} />
    </Page>
  );
};

const Diary: React.FC<{ classId?: string }> = ({ classId }) => {
  const { t } = useLang();
  return classId ? <DiaryView classId={classId} /> : <Empty icon="bi-door-open">{t('Not in a class yet')}</Empty>;
};

export const StudentDiary: React.FC = () => <OwnPage title="Class diary">{(me) => <Diary classId={me.classId} />}</OwnPage>;

export const ParentDiary: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('Class diary')}>{(child) => <Diary classId={child.classId} />}</ChildPage>;
};
