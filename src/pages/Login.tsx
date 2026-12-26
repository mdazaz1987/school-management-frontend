import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { PublicPage } from '../components/PublicPage';

export const Login: React.FC = () => {
  const { login, isAuthenticated } = useAuth();
  const { setup, school, showLoginOf } = useSchool();
  const { t } = useLang();
  const location = useLocation();
  const navigate = useNavigate();
  const { school: linked } = useParams(); // /s/green-valley, the school's own login page
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (linked && !isAuthenticated) showLoginOf(linked);
  }, [linked, isAuthenticated, showLoginOf]);

  if (setup?.needsSetup) return <Navigate to="/setup" replace />;
  if (isAuthenticated) return <Navigate to={(location.state as any)?.from || '/dashboard'} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password, school?.id || setup?.school?.id);
    } catch (err: any) {
      const minutes = err?.response?.status === 429 && /\d+/.exec(err.response.data?.message || '')?.[0];
      setError(minutes ? t('Too many wrong passwords. Try again in {minutes} minutes, or ask the school office for a new password.', { minutes }) : t(errorText(err, 'Incorrect sign-in details. Check the email or admission number, and the password.')));
      setBusy(false);
    }
  };

  return (
    <PublicPage subtitle={t('Sign in to your account')}>
      {(location.state as any)?.message && <Alert variant="success">{(location.state as any).message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={submit}>
        <Form.Group className="mb-3" controlId="email">
          <Form.Label>{t('Admission number or email')}</Form.Label>
          <Form.Control
            type="text" size="lg" required autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Form.Group>
        <Form.Group className="mb-2" controlId="password">
          <Form.Label>{t('Password')}</Form.Label>
          <Form.Control
            type="password" size="lg" required autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Form.Group>
        <div className="text-end mb-4">
          <Link to="/forgot-password">{t('Forgot password?')}</Link>
        </div>
        <Button type="submit" size="lg" className="w-100" disabled={busy}>
          {busy && <Spinner animation="border" size="sm" className="me-2" />}
          {t('Sign in')}
        </Button>
        {school && setup && !setup.school && (
          <div className="text-center mt-3">
            <Button variant="link" size="sm" onClick={() => { showLoginOf(null); navigate('/login', { replace: true }); }}>{t('Not your school?')}</Button>
          </div>
        )}
      </Form>
    </PublicPage>
  );
};
