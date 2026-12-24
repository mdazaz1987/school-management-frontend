import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Row } from 'react-bootstrap';
import { Section, useFields } from '../../components/Fields';
import { Loading } from '../../components/Page';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LangContext';
import { useLoad } from '../../hooks/useLoad';
import { EmailConfig, schoolService } from '../../services/schoolService';
import { Installation, setupService } from '../../services/setupService';
import { SaveBar } from './SaveBar';
import { useSaver } from './useSaver';

export const EmailSettings: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const id = user?.schoolId || '';
  const saver = useSaver();
  const [form, setForm] = useState<EmailConfig>({});
  const [testEmail, setTestEmail] = useState(user?.email || '');
  // Nothing saved yet is no fault
  const { data, loading } = useLoad(() => schoolService.getEmailConfig(id).catch(() => null), [id]);
  useEffect(() => setForm(data || { smtpPort: 587, enableTLS: true, enableSSL: false }), [data]);
  const { input, check } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  if (loading) return <Loading />;
  return (
    <Form onSubmit={(e) => { e.preventDefault(); saver.run(() => schoolService.updateEmailConfig(id, form)); }}>
      <Section title="Sending e-mail" hint="With this the school sends logins, password links and urgent messages from its own address.">
        <Row>
          {input('smtpHost', 'Mail server', { required: true, placeholder: 'smtp.example.com' })}
          {input('smtpPort', 'Port', { type: 'number', min: 1, max: 65535, required: true })}
          {input('smtpUsername', 'User name', { required: true })}
          {input('smtpPassword', 'Password', { type: 'password', hint: 'Leave empty to keep the saved one.' })}
          {input('fromEmail', 'Sender address', { type: 'email', required: true })}
          {input('fromName', 'Sender name')}
          {check('enableTLS', 'STARTTLS (usual with port 587)', undefined, 6)}
          {check('enableSSL', 'SSL (usual with port 465)', undefined, 6)}
        </Row>
      </Section>
      <Section title="Try it">
        <Row className="g-2">
          <Col md={6}><Form.Control type="email" aria-label={t('Send a test to')} placeholder={t('Send a test to')} value={testEmail} onChange={(e) => setTestEmail(e.target.value)} /></Col>
          <Col><Button variant="outline-primary" disabled={saver.busy || !testEmail || !form.smtpHost} onClick={() => saver.run(() => schoolService.testEmail(id, { ...form, enableSSL: !!form.enableSSL, enableTLS: !!form.enableTLS, testEmail }), 'Test e-mail sent.')}>{t('Send a test')}</Button></Col>
        </Row>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};

export const InstallationSettings: React.FC = () => {
  const { hasRole, setUser } = useAuth();
  const { t } = useLang();
  const saver = useSaver();
  const superAdmin = hasRole('SUPER_ADMIN');
  const [form, setForm] = useState<Installation | null>(null);
  const [password, setPassword] = useState('');
  const { data, error } = useLoad(() => setupService.installation(), []);
  useEffect(() => setForm(data || null), [data]);
  const { input } = useFields(form || ({} as Installation), (part) => setForm((f) => f && { ...f, ...part }));
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!form) return <Loading />;

  if (!superAdmin) {
    if (!form.canClaimSuperAdmin) return <Alert variant="info">{t('Only the super admin can change this.')}</Alert>;
    return (
      <Section title="Become super admin" hint="Nobody runs this installation yet. The super admin adds schools and administrators.">
        <Form onSubmit={(e) => {
          e.preventDefault();
          saver.run(async () => {
            await setupService.claimSuperAdmin(password);
            setUser(null);
            window.location.assign('/dashboard');
          });
        }}>
          <Form.Group className="mb-3" controlId="claimPassword" style={{ maxWidth: 420 }}>
            <Form.Label>{t('Your password')}</Form.Label>
            <Form.Control type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Form.Group>
          <SaveBar saver={saver} />
        </Form>
      </Section>
    );
  }
  return (
    <Form onSubmit={(e) => { e.preventDefault(); saver.run(() => setupService.updateInstallation({ productName: form.productName || '', frontendUrl: form.frontendUrl || '' })); }}>
      <Section title="This installation">
        <Row>
          {input('productName', 'Product name', { required: true, hint: 'Shown when there are several schools and none is chosen yet.' })}
          {input('frontendUrl', 'Address of this app', { type: 'url', placeholder: window.location.origin, hint: 'Used for the links in e-mails.' })}
        </Row>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};
