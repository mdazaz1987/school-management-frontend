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
  // Classes with the same subjects share a row
  const byClass = new Map<string, string[]>();
  subjects.forEach((s) => s.classes.forEach((c) => byClass.set(c, [...(byClass.get(c) || []), ...(without.includes(s.code) ? [] : [s.name])])));
  const groups = new Map<string, string[]>();
  byClass.forEach((names, c) => groups.set(names.join(', ') || '-', [...(groups.get(names.join(', ') || '-') || []), c]));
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
        <p className="text-muted">{t('Untick what your school does not teach. In the next step you choose the subjects of each class.')}</p>
        <div className="mb-3">
          {subjects.map((s) => (
            <Form.Check
              inline key={s.code} id={`standard-${s.code}`} label={s.name} checked={!without.includes(s.code)}
              onChange={(e) => setWithout((all) => (e.target.checked ? all.filter((x) => x !== s.code) : [...all, s.code]))}
            />
          ))}
        </div>
        <Table responsive className="mb-0 align-middle">
          <thead><tr><th style={{ width: '30%' }}>{t('Classes')}</th><th>{t('Subjects')}</th></tr></thead>
          <tbody>
            {Array.from(groups).map(([names, classes]) => <tr key={names}><td><strong>{classes.join(', ')}</strong></td><td>{names}</td></tr>)}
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
