import React, { useState } from 'react';
import { Alert, Button, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Navigate } from 'react-router-dom';
import { useSchool } from '../contexts/SchoolContext';
import { useLang } from '../contexts/LangContext';
import { setupService } from '../services/setupService';
import { authService } from '../services/authService';
import { errorText } from '../services/api';
import { PublicPage } from '../components/PublicPage';
import { BOARDS } from '../utils/boards';
import { SCHOOL_LEVELS } from '../utils/schoolLevels';
import { MIN_PASSWORD_LENGTH } from '../components/ChangePasswordForm';

/** First start of a new installation: names the school and creates the super admin. */
export const Setup: React.FC = () => {
  const { setup } = useSchool();
  const { t } = useLang();
  const [form, setForm] = useState({ schoolName: '', firstName: '', lastName: '', email: '', password: '', level: '', board: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (setup && !setup.needsSetup) return <Navigate to="/login" replace />;

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await setupService.setup(form);
      await authService.login({ email: form.email, password: form.password });
      window.location.assign('/settings?tab=school');
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <PublicPage wide title={t('Set up your school')} subtitle={t('This is needed only once. Everything can be changed later in Settings.')}>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={submit}>
        <Form.Group className="mb-4" controlId="schoolName">
          <Form.Label>{t('School name')}</Form.Label>
          <Form.Control size="lg" required value={form.schoolName} onChange={set('schoolName')} />
        </Form.Group>
        <Form.Group className="mb-4" controlId="board">
          <Form.Label>{t('Board')}</Form.Label>
          <Form.Select required value={form.board} onChange={(e) => setForm({ ...form, board: e.target.value })}>
            <option value="">{t('Choose')}</option>
            {BOARDS.map((x) => <option key={x.value} value={x.value}>{t(x.label)}</option>)}
          </Form.Select>
        </Form.Group>
        <Form.Group className="mb-4" controlId="level">
          <Form.Label>{t('Level of the school')}</Form.Label>
          <Form.Select required value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
            <option value="">{t('Choose')}</option>
            {SCHOOL_LEVELS.map((x) => <option key={x.value} value={x.value}>{t(x.label)}</option>)}
          </Form.Select>
          <Form.Text>{t('Its classes are created with section A and the usual subjects of the board. All of it can be changed later.')}</Form.Text>
        </Form.Group>
        <h5>{t('Your account (super admin)')}</h5>
        <Row>
          <Form.Group as={Col} md={6} className="mb-3" controlId="firstName">
            <Form.Label>{t('First name')}</Form.Label>
            <Form.Control required value={form.firstName} onChange={set('firstName')} />
          </Form.Group>
          <Form.Group as={Col} md={6} className="mb-3" controlId="lastName">
            <Form.Label>{t('Last name')}</Form.Label>
            <Form.Control required value={form.lastName} onChange={set('lastName')} />
          </Form.Group>
          <Form.Group as={Col} md={6} className="mb-3" controlId="email">
            <Form.Label>{t('Email')}</Form.Label>
            <Form.Control type="email" required autoComplete="username" value={form.email} onChange={set('email')} />
          </Form.Group>
          <Form.Group as={Col} md={6} className="mb-3" controlId="password">
            <Form.Label>{t('Password')}</Form.Label>
            <Form.Control
              type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password"
              value={form.password} onChange={set('password')}
            />
            <Form.Text>{t('At least 8 characters.')}</Form.Text>
          </Form.Group>
        </Row>
        <Button type="submit" size="lg" className="w-100" disabled={busy}>
          {busy && <Spinner animation="border" size="sm" className="me-2" />}
          {t('Create school')}
        </Button>
      </Form>
    </PublicPage>
  );
};
