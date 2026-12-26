import React, { useEffect, useState } from 'react';
import { Button, Form, ListGroup } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { studentService } from '../services/studentService';
import { FeeStudent, Student } from '../types';
import { fullName } from '../utils/format';

async function searchAll(q: string): Promise<Student[]> {
  const [byName, byNumber] = await Promise.all([
    studentService.searchStudents(q),
    studentService.getStudentByAdmissionNumber(q).catch(() => null),
  ]);
  return byNumber ? [byNumber, ...byName.filter((s) => s.id !== byNumber.id)] : byName;
}

interface StudentPickerProps<T> {
  value: T | null;
  onChange: (student: T | null) => void;
  /** Where to look instead of in the full records. It has to stay the same function from one drawing to the next. */
  search?: (query: string) => Promise<T[]>;
}

/** Finds a student by name or admission number. */
export function StudentPicker<T extends FeeStudent = Student>({
  value, onChange, search = searchAll as unknown as (query: string) => Promise<T[]>,
}: StudentPickerProps<T>) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<T[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setFound(null);
      return;
    }
    let current = true;
    const id = window.setTimeout(async () => {
      try {
        const students = await search(q);
        if (!current) return;
        setError('');
        setFound(students);
      } catch (e) {
        if (current) setError(errorText(e));
      }
    }, 300);
    return () => {
      current = false;
      window.clearTimeout(id);
    };
  }, [query, search]);

  if (value) {
    return (
      <div className="d-flex align-items-center justify-content-between border rounded p-2">
        <div>
          <strong>{fullName(value)}</strong>
          <div className="small text-muted">{[value.className, value.admissionNumber].filter(Boolean).join(' • ')}</div>
        </div>
        <Button size="sm" variant="outline-secondary" onClick={() => { setQuery(''); onChange(null); }}>{t('Change')}</Button>
      </div>
    );
  }
  return (
    <>
      <Form.Control type="search" aria-label={t('Student')} placeholder={t('Name or admission number')} value={query} onChange={(e) => setQuery(e.target.value)} />
      {error && <div className="small text-danger mt-1">{error}</div>}
      {found && (
        <ListGroup className="mt-1" style={{ maxHeight: 260, overflowY: 'auto' }}>
          {found.length === 0 && <ListGroup.Item className="text-muted">{t('Nobody found')}</ListGroup.Item>}
          {found.slice(0, 30).map((s) => (
            <ListGroup.Item key={s.id} action type="button" onClick={() => onChange(s)}>
              {fullName(s)} <span className="small text-muted">{[s.className, s.admissionNumber].filter(Boolean).join(' • ')}</span>
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}
    </>
  );
}
