import React, { useEffect, useRef, useState } from 'react';
import { Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Facts, Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { MyPayAccount } from '../components/PayAccount';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { authService } from '../services/authService';
import { profileService, ProfileUpdateData } from '../services/profileService';
import { isOn } from '../utils/features';
import { fullName, readable } from '../utils/format';

/** An address of their own to sign in with, next to the admission number or the mobile number. */
const SignInEmail: React.FC<{ email: string; optional: boolean; saving: boolean; save: (email: string, password: string) => void }> = ({ email, optional, saving, save }) => {
  const { t } = useLang();
  const [form, setForm] = useState({ signInEmail: email, currentPassword: '' });
  const { input } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  return (
    <Section title="Sign in with email" hint={optional ? 'If you add an email, you can sign in with it too, and get a new password by email when you forget yours. The admission number goes on working.' : 'You can sign in with this email, and get a new password by email when you forget yours.'}>
      <Form onSubmit={(e) => { e.preventDefault(); save(form.signInEmail, form.currentPassword); }}>
        <Row>
          {input('signInEmail', 'Email', { type: 'email', required: !optional })}
          {input('currentPassword', 'Current password', { type: 'password', required: true })}
        </Row>
        <Button type="submit" disabled={saving || form.signInEmail.trim() === email}>{t('Save email')}</Button>
      </Form>
    </Section>
  );
};

export const Profile: React.FC = () => {
  const { user, setUser, hasRole } = useAuth();
  const { t } = useLang();
  const { school, rules } = useSchool();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ProfileUpdateData>({ firstName: '', lastName: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const { input } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  const { data, loading, error, setError, reload } = useLoad(() => profileService.getProfile(), []);

  useEffect(() => {
    if (data) setForm({ firstName: data.firstName || '', lastName: data.lastName || '', phoneNumber: data.phoneNumber || '', address: data.address || '' });
  }, [data]);

  const run = async (action: () => Promise<any>, done: string) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await action();
      const fresh = await authService.refresh(); // the name and photo in the header
      if (fresh) setUser(fresh.user);
      await reload();
      setMessage(t(done));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <Page
      title={t('Profile')}
      actions={<Button variant="outline-primary" onClick={() => navigate('/settings')}>{t('Change password')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading && !data}
    >
      <Row>
        <Col lg={4}>
          <Card className="border-0 shadow-sm mb-4 text-center">
            <Card.Body>
              <Avatar src={data?.profilePhoto} size={120} />
              <h4 className="mt-3 mb-1">{fullName(user)}</h4>
              <p className="text-muted">{hasRole('FAMILY') ? t('Parent And Student') : user?.roles.map((r) => t(readable(r))).join(', ')}</p>
              <Form.Control ref={fileInput} type="file" className="d-none" aria-label={t('Photo')} accept="image/png,image/jpeg,image/gif,image/webp" onChange={(e) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (file) run(() => profileService.uploadPhoto(file), 'Photo saved.');
              }} />
              <div className="d-flex justify-content-center gap-2">
                <Button size="sm" variant="outline-primary" disabled={saving} onClick={() => fileInput.current?.click()}>{t('Choose a photo')}</Button>
                {data?.profilePhoto && <Button size="sm" variant="outline-danger" disabled={saving} onClick={() => run(profileService.deletePhoto, 'Photo removed.')}>{t('Remove')}</Button>}
              </div>
              <Form.Text>{t('PNG, JPG, GIF or WebP, up to 5 MB')}</Form.Text>
            </Card.Body>
          </Card>
          <Section title="Account"><Facts facts={[['Mobile number to sign in', data?.loginMobile], ['Email', data?.email], ['School', school?.name]]} /></Section>
        </Col>
        <Col lg={8}>
          <Section title="Personal details">
            <Form onSubmit={(e) => { e.preventDefault(); run(() => profileService.updateProfile(form), 'Profile saved.'); }}>
              <Row>
                {input('firstName', 'First name', { required: true })}
                {input('lastName', 'Last name', { required: true })}
                {input('phoneNumber', 'Phone', { type: 'tel' })}
                {input('address', 'Address', { md: 12, rows: 2 })}
              </Row>
              <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save')}</Button>
            </Form>
          </Section>
          {data && hasRole('STUDENT', 'PARENT') && !hasRole('TEACHER', 'ADMIN') && (
            <SignInEmail key={data.email || ''} email={data.email || ''} optional={hasRole('STUDENT', 'FAMILY')} save={(email, password) => run(() => profileService.changeEmail(email, password), 'Email saved.')} saving={saving} />
          )}
          {hasRole('TEACHER') && isOn(rules, 'payroll') && <div id="salary-account"><MyPayAccount /></div>}
        </Col>
      </Row>
    </Page>
  );
};
