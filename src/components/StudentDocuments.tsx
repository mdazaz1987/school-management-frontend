import React, { useState } from 'react';
import { Alert, Button } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { NewDocument, StudentDocument, studentDocumentService } from '../services/studentDocumentService';
import { Student } from '../types';
import { missingCopies, olderCopies } from '../utils/admissionPapers';
import { formatDate } from '../utils/format';
import { Attachments } from './Attachments';
import { ConfirmDialog } from './ConfirmDialog';
import { DocumentPicker } from './DocumentPicker';
import { Section } from './Fields';

/** The documents of a student, for the office: open, add and delete them. */
export const StudentDocuments: React.FC<{ student: Student }> = ({ student }) => {
  const studentId = student.id;
  const previousSchool = student.academicInfo?.previousSchool;
  const { t } = useLang();
  const { rules } = useSchool();
  const { data, error, setError, reload } = useLoad(() => studentDocumentService.list(studentId), [studentId]);
  const [added, setAdded] = useState<NewDocument[]>([]);
  const [deleting, setDeleting] = useState<StudentDocument | null>(null);
  const [busy, setBusy] = useState(false);

  const act = async (work: () => Promise<void>) => {
    setBusy(true);
    let failed = '';
    try {
      await work();
    } catch (e) {
      failed = errorText(e);
    }
    // Some may have been saved before one failed
    await reload();
    setError(failed);
    setBusy(false);
  };
  const save = () => act(() => studentDocumentService.addAll(studentId, added, (d) => setAdded((list) => list.filter((x) => x.id !== d.id))));
  const remove = () => act(async () => {
    if (deleting) await studentDocumentService.delete(studentId, deleting.id);
  }).then(() => setDeleting(null));

  const missing = data ? missingCopies(rules, [...data.map((d) => d.name), ...olderCopies(student)], previousSchool) : [];

  return (
    <Section title="Documents" hint="Only the school office can see them.">
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{t(error)}</Alert>}
      {missing.length > 0 && <Alert variant="warning" className="py-2">{t('Still missing: {names}', { names: missing.map((x) => t(x)).join(', ') })}</Alert>}
      {data?.length === 0 && <p className="text-muted">{t('No documents yet')}</p>}
      {!!data?.length && (
        <ul className="list-group mb-3">
          {data.map((d) => (
            <li key={d.id} className="list-group-item d-flex justify-content-between align-items-center gap-2">
              <div>
                <strong>{t(d.name)}</strong>
                <div className="small text-muted">{[formatDate(d.createdAt, ''), d.addedByName].filter(Boolean).join(' • ')}</div>
                <Attachments files={[d.filename]} load={() => studentDocumentService.file(studentId, d.id)} />
              </div>
              <Button size="sm" variant="outline-danger" aria-label={`${t('Delete')} ${t(d.name)}`} onClick={() => setDeleting(d)}><i className="bi bi-trash"></i></Button>
            </li>
          ))}
        </ul>
      )}
      <DocumentPicker documents={added} onChange={setAdded} disabled={busy} previousSchool={previousSchool} />
      {added.length > 0 && <Button className="mt-3" disabled={busy} onClick={save}>{busy ? t('Saving...') : t('Save documents')}</Button>}
      <ConfirmDialog show={!!deleting} title={t('Delete "{name}"?', { name: deleting ? t(deleting.name) : '' })} confirm={t('Delete')} busy={busy} onHide={() => setDeleting(null)} onConfirm={remove} />
    </Section>
  );
};
