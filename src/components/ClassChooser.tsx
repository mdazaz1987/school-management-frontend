import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Modal, Spinner, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { ClassChoice } from '../types';

const SECTIONS = ['A', 'B', 'C', 'D', 'E'];

/** Ticks for the classes and sections of the school; those that are new are created together. */
export const ClassChooser: React.FC<{ show: boolean; onHide: () => void; onDone: () => void }> = ({ show, onHide, onDone }) => {
  const { t } = useLang();
  const [choices, setChoices] = useState<ClassChoice[] | null>(null);
  const [ticks, setTicks] = useState<{ className: string; section: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!show) return;
    setTicks([]);
    setError('');
    setChoices(null);
    classService.choices().then(setChoices).catch((e) => setError(errorText(e)));
  }, [show]);
  const ticked = (className: string, section: string) => ticks.some((x) => x.className === className && x.section === section);

  const add = async () => {
    setBusy(true);
    setError('');
    try {
      await classService.addChosen(ticks);
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} scrollable>
      <Modal.Header closeButton><Modal.Title>{t('Choose classes')}</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        <p className="text-muted">{t('Tick the classes and sections of your school. Those that already exist are ticked and stay.')}</p>
        {!choices && !error && <Spinner animation="border" size="sm" />}
        {choices && (
          <Table className="mb-0 align-middle text-center">
            <thead><tr><th className="text-start">{t('Class')}</th>{SECTIONS.map((s) => <th key={s}>{s}</th>)}</tr></thead>
            <tbody>
              {choices.map((c) => (
                <tr key={c.className}>
                  <td className="text-start"><strong>{c.className}</strong></td>
                  {SECTIONS.map((s) => {
                    const exists = c.sections.includes(s);
                    return (
                      <td key={s}>
                        <Form.Check
                          aria-label={`${c.className}-${s}`} id={`choice-${c.className}-${s}`} disabled={exists} checked={exists || ticked(c.className, s)}
                          onChange={(e) => setTicks((all) => (e.target.checked ? [...all, { className: c.className, section: s }] : all.filter((x) => x.className !== c.className || x.section !== s)))}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
        <Button disabled={busy || !ticks.length} onClick={add}>{ticks.length ? t('Add {count} classes', { count: ticks.length }) : t('Add')}</Button>
      </Modal.Footer>
    </Modal>
  );
};
