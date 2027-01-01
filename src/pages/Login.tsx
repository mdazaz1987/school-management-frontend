import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { PublicPage } from '../components/PublicPage';
import { SchoolFinder } from '../components/SchoolFinder';
import { SignedInElsewhere } from '../components/SignedInElsewhere';

/**
 * Everybody signs in on the page of their own school, /s/green-valley. The main page, /login, leads there;
 * only the super admin signs in on it. With a single school the main page is the page of that school.
 */
export const Login: React.FC = () => {
  const { login, isAuthenticated } = useAuth();
  const { setup, school, showLoginOf, unknownLogin } = useSchool();
  const { t } = useLang();
  const location = useLocation();
  const navigate = useNavigate();
  const { school: linked } = useParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const signedInHere = useRef(false);
  const [busy, setBusy] = useState(false);
  const [superAdmin, setSuperAdmin] = useState(false);

  useEffect(() => {
    if (linked && !isAuthenticated) showLoginOf(linked);
    setError('');
    setSuperAdmin(false);
  }, [linked, isAuthenticated, showLoginOf]);

  // After signing out the page is opened by the id of the school: show the address people know
  const code = linked && linked === school?.id && !isAuthenticated ? school?.loginCode : undefined;
  useEffect(() => {
    if (code) navigate(`/s/${code}`, { replace: true, state: location.state });
  }, [code, navigate, location.state]);

  if (setup?.needsSetup) return <Navigate to="/setup" replace />;
  if (isAuthenticated) {
    const from = (location.state as any)?.from || '/dashboard';
    return linked && !signedInHere.current ? <SignedInElsewhere page={linked} from={from} /> : <Navigate to={from} replace />;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    signedInHere.current = true;
    try {
      await login(email.trim(), password, linked);
    } catch (err: any) {
      signedInHere.current = false;
      const minutes = err?.response?.status === 429 && /\d+/.exec(err.response.data?.message || '')?.[0];
      setError(minutes ? t('Too many wrong passwords. Try again in {minutes} minutes, or ask the school office for a new password.', { minutes }) : t(errorText(err, 'Incorrect sign-in details. Check the mobile number, admission number or email, and the password.')));
      setBusy(false);
    }
  };

  const message = (location.state as any)?.message;
  const unknown = !!linked && unknownLogin === linked;
  const main = unknown || (!linked && !!setup && !setup.school);

  const form = (
    <Form onSubmit={submit}>
      <Form.Group className="mb-3" controlId="email">
        <Form.Label>{main ? t('Email') : t('Student ID (admission number), mobile number or email')}</Form.Label>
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
    </Form>
  );

  if (main) {
    return (
      <PublicPage noSchool subtitle={t('Choose your school to sign in')}>
        {message && <Alert variant="success">{message}</Alert>}
        {unknown && <Alert variant="warning">{t('There is no school at this address. Search for your school by its name.')}</Alert>}
        <SchoolFinder last={school && { page: school.loginCode || school.id, name: school.name, city: school.address?.city }} />
        <hr className="my-4" />
        {superAdmin && !unknown ? (
          <>
            {error && <Alert variant="danger">{error}</Alert>}
            {form}
          </>
        ) : (
          <div className="text-center">
            {unknown ? <Link to="/login" className="small">{t('Super admin sign-in')}</Link>
              : <Button variant="link" size="sm" onClick={() => setSuperAdmin(true)}>{t('Super admin sign-in')}</Button>}
          </div>
        )}
      </PublicPage>
    );
  }

  return (
    <PublicPage noSchool={!linked && !setup?.school} subtitle={t('Sign in to your account')}>
      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      {form}
      {linked && !setup?.school && (
        <div className="text-center mt-3">
          <Link to="/login" className="small">{t('Not your school? Find yours')}</Link>
        </div>
      )}
    </PublicPage>
  );
};
