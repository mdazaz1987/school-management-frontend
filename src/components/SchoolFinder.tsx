import React, { useEffect, useState } from 'react';
import { Form, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { FoundSchool, schoolService } from '../services/schoolService';

const MIN_LETTERS = 3;

/** Leads people who do not know the address to the login page of their school. */
export const SchoolFinder: React.FC<{ /** The school this browser was used for last. */ last?: FoundSchool | null }> = ({ last }) => {
  const { t } = useLang();
  const [name, setName] = useState('');
  const [found, setFound] = useState<{ schools: FoundSchool[]; more: boolean } | null>(null);
  const [error, setError] = useState('');
  const typed = name.trim();
  const enough = typed.length >= MIN_LETTERS;

  useEffect(() => {
    setFound(null);
    setError('');
    if (!enough) return;
    let current = true;
    const timer = setTimeout(() => {
      schoolService.search(typed)
        .then((result) => current && setFound(result))
        .catch((err) => current && setError(errorText(err)));
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [typed, enough]);

  const shown = enough ? found?.schools || [] : last ? [last] : [];
  return (
    <>
      <Form.Group controlId="findSchool">
        <Form.Label>{t('Find your school')}</Form.Label>
        <Form.Control
          type="search" size="lg" autoComplete="off" maxLength={100} placeholder={t('Name of the school')} value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Form.Group>
      <div aria-live="polite">
        {shown.length > 0 && (
          <ListGroup className="mt-2">
            {shown.map((s) => (
              <ListGroup.Item key={s.page} action as={Link} to={`/s/${encodeURIComponent(s.page)}`} className="d-flex align-items-center">
                <span className="me-auto">
                  <span className="d-block fw-semibold">{s.name}</span>
                  {s.city && <small className="text-muted">{s.city}</small>}
                </span>
                <i className="bi bi-chevron-right text-muted"></i>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
        <Form.Text className={error ? 'text-danger' : undefined}>
          {error ? t(error)
            : !enough ? t('Type at least 3 letters of the name.')
            : found?.more ? t('There are more matches. Type more of the name, or the city.')
            : found && !found.schools.length ? t('No school found. Check the spelling, or ask your school for its login address.')
            : null}
        </Form.Text>
      </div>
    </>
  );
};
