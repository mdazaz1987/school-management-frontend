import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { SchoolClass, Subject } from '../types';
import { classLabel } from '../utils/format';
import { subjectsOf } from './WorkPage';

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Every class with its own ticks, so that each can have different subjects. */
export const ClassSubjects: React.FC<{ show: boolean; classes: SchoolClass[]; subjects: Subject[]; onHide: () => void; onDone: () => void }> = ({ show, classes, subjects, onHide, onDone }) => {
  const { t } = useLang();
  const [ticks, setTicks] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const active = subjects.filter((s) => s.isActive);
  const now = (c: SchoolClass) => subjectsOf(c, subjects).map((s) => s.id);
  const changed = classes.filter((c) => ticks[c.id] && !same(ticks[c.id], now(c)));
  useEffect(() => {
    if (!show) return;
    setTicks({});
    setError('');
  }, [show]);

  const save = async () => {
    setError('');
    try {
      // One after the other: classes share the records of their subjects
      for (let i = 0; i < changed.length; i++) {
        setSaving(`${i + 1} / ${changed.length}`);
        await classService.updateClass(changed[i].id, { ...changed[i], subjects: ticks[changed[i].id], subjectsChosen: true });
      }
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving('');
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="xl" scrollable backdrop={changed.length ? 'static' : true}>
      <Modal.Header closeButton><Modal.Title>{t('Subjects of each class')}</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        <p className="text-muted">{t('Tick what each class studies. A subject that is missing here is created with "Add a subject".')}</p>
        {classes.map((c) => {
          const chosen = ticks[c.id] || now(c);
          return (
            <fieldset key={c.id} className="border-top py-2 row g-0">
              <legend className="col-md-2 fs-6 fw-bold mb-1">{classLabel(c)}</legend>
              <div className="col-md-10">
                {active.map((s) => (
                  <Form.Check
                    inline key={s.id} id={`${c.id}-${s.id}`} label={s.name} checked={chosen.includes(s.id)}
                    onChange={(e) => setTicks((all) => ({ ...all, [c.id]: e.target.checked ? [...chosen, s.id] : chosen.filter((x) => x !== s.id) }))}
                  />
                ))}
              </div>
            </fieldset>
          );
        })}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
        <Button disabled={!!saving || !changed.length} onClick={save}>{saving || t('Save')}</Button>
      </Modal.Footer>
    </Modal>
  );
};
