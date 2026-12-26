import React, { useState } from 'react';
import { Alert, Button, Form, Modal, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { subjectService } from '../services/subjectService';
import { StandardSubject } from '../types';

/** Shows the usual CBSE subjects for the classes that have none, and adds those that stay ticked. */
export const StandardSubjects: React.FC<{ show: boolean; subjects: StandardSubject[]; onHide: () => void; onDone: () => void }> = ({ show, subjects, onHide, onDone }) => {
  const { t } = useLang();
  const [without, setWithout] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const chosen = subjects.map((s) => s.code).filter((code) => !without.includes(code));
  const add = async () => {
    setBusy(true);
    setError('');
    try {
      await subjectService.addStandard(chosen);
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal show={show} onHide={onHide} size="lg" scrollable>
      <Modal.Header closeButton><Modal.Title>{t('Usual CBSE subjects')}</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        <p className="text-muted">{t('Untick what your school does not teach. Names and classes can be changed later.')}</p>
        <Table responsive className="mb-0 align-middle">
          <thead><tr><th>{t('Subject')}</th><th>{t('Classes')}</th></tr></thead>
          <tbody>
            {subjects.map((s) => (
              <tr key={s.code}>
                <td>
                  <Form.Check
                    id={`standard-${s.code}`} label={s.name} checked={!without.includes(s.code)}
                    onChange={(e) => setWithout((all) => (e.target.checked ? all.filter((x) => x !== s.code) : [...all, s.code]))}
                  />
                </td>
                <td>{s.classes.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
        <Button disabled={busy || !chosen.length} onClick={add}>{t('Add these subjects')}</Button>
      </Modal.Footer>
    </Modal>
  );
};
