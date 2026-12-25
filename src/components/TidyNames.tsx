import React, { useState } from 'react';
import { Alert, Button, Modal, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { UntidyClass } from '../types';

/** Shows every class name that would change, old beside new, and changes them only when the admin agrees. */
export const TidyNames: React.FC<{ show: boolean; classes: UntidyClass[]; onHide: () => void; onDone: () => void }> = ({ show, classes, onHide, onDone }) => {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ready = classes.filter((c) => !c.problem);
  const rename = async () => {
    setBusy(true);
    setError('');
    try {
      await classService.tidyNames(ready.map(({ id, newClass, newSection }) => ({ id, newClass, newSection })));
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal show={show} onHide={onHide} size="lg" scrollable>
      <Modal.Header closeButton><Modal.Title>{t('New names of the classes')}</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        <Table responsive className="mb-0 align-middle">
          <thead><tr><th>{t('Class now')}</th><th>{t('Section now')}</th><th>{t('Students')}</th><th>{t('New name')}</th></tr></thead>
          <tbody>
            {classes.map((c) => (
              <tr key={c.id}>
                <td>{c.oldClass}{c.academicYear && <div className="small text-muted">{c.academicYear}</div>}</td>
                <td>{c.oldSection || '-'}</td>
                <td>{c.students}</td>
                <td>{c.problem ? <><span className="small">{t(c.problem)}</span> <Link to={`/classes/edit/${c.id}`}>{t('Edit')}</Link></> : <strong>{c.newName}</strong>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
        <Button disabled={busy || !ready.length} onClick={rename}>{t('Use the new names')}</Button>
      </Modal.Footer>
    </Modal>
  );
};
