import React, { useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { Student } from '../types';
import { classLabel, fullName } from '../utils/format';

/** Moves the chosen students of one class to another one, as at the start of a new school year. */
export const MoveStudents: React.FC<{
  students: Student[];
  fromClassId: string;
  onHide: () => void;
  onDone: (message: string) => void;
}> = ({ students, fromClassId, onHide, onDone }) => {
  const { t } = useLang();
  const [target, setTarget] = useState('');
  const [moved, setMoved] = useState<number | null>(null);
  const [failure, setFailure] = useState('');
  const { data, error } = useLoad(() => classService.getAllClasses(), []);
  const classes = (data || []).filter((c) => c.isActive && c.id !== fromClassId);

  const move = async (e: React.FormEvent) => {
    e.preventDefault();
    let done = 0;
    setMoved(0);
    setFailure('');
    try {
      const capacity = classes.find((c) => c.id === target)?.capacity;
      const room = capacity ? capacity - (await classService.getClassStudents(target)).length : students.length;
      if (room < students.length) {
        setFailure(t('The class has room for {count} more students. Move its own students first or raise its capacity.', { count: Math.max(0, room) }));
        setMoved(null);
        return;
      }
      for (const student of students) {
        await classService.addStudent(target, student.id);
        setMoved(done += 1);
      }
      onDone(t('{count} students are in {class} now.', { count: done, class: classLabel(classes.find((c) => c.id === target)) }));
    } catch (err) {
      // Those who moved stay moved; the list shows who is left
      setFailure(`${t('{name} could not be moved', { name: fullName(students[done]) })}: ${errorText(err)}`);
      setMoved(null);
      if (done > 0) onDone('');
    }
  };

  return (
    <Modal show onHide={moved === null ? onHide : undefined}>
      <Form onSubmit={move}>
        <Modal.Header closeButton={moved === null}><Modal.Title>{t('Move {count} students', { count: students.length })}</Modal.Title></Modal.Header>
        <Modal.Body>
          {(error || failure) && <Alert variant="danger">{failure || error}</Alert>}
          <Form.Group controlId="moveTo">
            <Form.Label>{t('New class')}</Form.Label>
            <Form.Select required value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">{t('Choose a class')}</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{[classLabel(c), c.academicYear].filter(Boolean).join(' • ')}</option>)}
            </Form.Select>
            <Form.Text className="text-muted">{t('Roll numbers, fees and exam results stay as they are.')}</Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={moved !== null} onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={!target || moved !== null}>{moved === null ? t('Move') : `${moved} / ${students.length}`}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};
