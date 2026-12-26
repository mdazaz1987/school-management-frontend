import React, { useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../services/authService';
import { errorText } from '../services/api';
import { loginPath } from '../services/session';
import { useLang } from '../contexts/LangContext';
import { PublicPage } from '../components/PublicPage';
import { MIN_PASSWORD_LENGTH } from '../components/ChangePasswordForm';

export const ResetPassword: React.FC = () => {
  const { t } = useLang();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== again) {
      setError(t('The two new passwords are not the same.'));
      return;
    }
    setError('');
    setBusy(true);
    try {
      const done = await authService.resetPassword(token, password);
      navigate(done.loginPath || loginPath(), { state: { message: t('Password changed. You can sign in now.') } });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <PublicPage title={t('New password')}>
      {error && <Alert variant="danger">{error}</Alert>}
      {!token ? (
        <Alert variant="warning">{t('This link is not complete. Open it again from the email.')}</Alert>
      ) : (
        <Form onSubmit={submit}>
          <Form.Group className="mb-3" controlId="password">
            <Form.Label>{t('New password')}</Form.Label>
            <Form.Control
              type="password" size="lg" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password"
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
            <Form.Text>{t('At least 8 characters.')}</Form.Text>
          </Form.Group>
          <Form.Group className="mb-4" controlId="again">
            <Form.Label>{t('New password again')}</Form.Label>
            <Form.Control
              type="password" size="lg" required autoComplete="new-password" value={again}
              onChange={(e) => setAgain(e.target.value)}
            />
          </Form.Group>
          <Button type="submit" className="w-100" size="lg" disabled={busy}>
            {busy && <Spinner animation="border" size="sm" className="me-2" />}
            {t('Save new password')}
          </Button>
        </Form>
      )}
      <div className="text-center mt-3">
        <Link to={loginPath()}>{t('Back to sign in')}</Link>
      </div>
    </PublicPage>
  );
};
