import React, { useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { authService } from '../services/authService';
import { errorText } from '../services/api';
import { useLang } from '../contexts/LangContext';

export const MIN_PASSWORD_LENGTH = 8;

export const ChangePasswordForm: React.FC<{ onChanged: () => void }> = ({ onChanged }) => {
  const { t } = useLang();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== again) {
      setError(t('The two new passwords are not the same.'));
      return;
    }
    setError('');
    setSaving(true);
    try {
      await authService.changePassword(current, next);
      setCurrent('');
      setNext('');
      setAgain('');
      onChanged();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const field = (id: string, label: string, value: string, set: (v: string) => void, autoComplete: string, minLength?: number) => (
    <Form.Group className="mb-3" controlId={id}>
      <Form.Label>{t(label)}</Form.Label>
      <Form.Control
        type="password" value={value} required minLength={minLength} autoComplete={autoComplete}
        onChange={(e) => set(e.target.value)}
      />
    </Form.Group>
  );

  return (
    <Form onSubmit={submit}>
      {error && <Alert variant="danger">{error}</Alert>}
      {field('current-password', 'Current password', current, setCurrent, 'current-password')}
      {field('new-password', 'New password', next, setNext, 'new-password', MIN_PASSWORD_LENGTH)}
      {field('repeat-password', 'New password again', again, setAgain, 'new-password', MIN_PASSWORD_LENGTH)}
      <Form.Text className="d-block mb-3">{t('At least 8 characters.')}</Form.Text>
      <Button type="submit" disabled={saving}>
        {saving && <Spinner animation="border" size="sm" className="me-2" />}
        {t('Change password')}
      </Button>
    </Form>
  );
};
