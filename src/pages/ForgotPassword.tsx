import React, { useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { authService } from '../services/authService';
import { errorText } from '../services/api';
import { useLang } from '../contexts/LangContext';
import { PublicPage } from '../components/PublicPage';

export const ForgotPassword: React.FC = () => {
  const { t } = useLang();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicPage title={t('Forgot password?')} subtitle={t('Enter your email to receive a link for a new password.')}>
      {error && <Alert variant="danger">{error}</Alert>}
      {sent ? (
        <Alert variant="success">
          {t('If this email has an account, a link is on its way. If nothing arrives, ask your school office to reset your password.')}
        </Alert>
      ) : (
        <Form onSubmit={submit}>
          <Form.Group className="mb-3" controlId="email">
            <Form.Label>{t('Email')}</Form.Label>
            <Form.Control type="email" size="lg" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Form.Group>
          <Button type="submit" className="w-100" size="lg" disabled={busy}>
            {busy && <Spinner animation="border" size="sm" className="me-2" />}
            {t('Send link')}
          </Button>
        </Form>
      )}
      <div className="text-center mt-3">
        <Link to="/login">{t('Back to sign in')}</Link>
      </div>
    </PublicPage>
  );
};
