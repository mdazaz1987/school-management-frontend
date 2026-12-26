import React, { useEffect, useState } from 'react';
import { Alert, Form, Row } from 'react-bootstrap';
import { ChangePasswordForm } from '../../components/ChangePasswordForm';
import { Section, useFields } from '../../components/Fields';
import { Loading } from '../../components/Page';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LangContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useLoad } from '../../hooks/useLoad';
import { NotificationPreferences, notificationService } from '../../services/notificationService';
import { SaveBar } from './SaveBar';
import { useSaver } from './useSaver';

export const PasswordSettings: React.FC = () => {
  const { t } = useLang();
  const { passwordChanged } = useAuth();
  const [done, setDone] = useState(false);
  return (
    <Section title="Change password">
      {done && <Alert variant="success">{t('Password changed.')}</Alert>}
      <div style={{ maxWidth: 420 }}><ChangePasswordForm onChanged={() => { setDone(true); passwordChanged(); }} /></div>
    </Section>
  );
};

export const PreferenceSettings: React.FC = () => {
  const { lang, setLang } = useLang();
  const { theme, setTheme, colorTheme, setColorTheme } = useTheme();
  const { select } = useFields({ lang, theme, colorTheme }, (part) => {
    if (part.lang) setLang(part.lang);
    if (part.theme) setTheme(part.theme);
    if (part.colorTheme) setColorTheme(part.colorTheme);
  });
  return (
    <Section title="Language and look" hint="Kept on this device.">
      <Row>
        {select('lang', 'Language', [{ value: 'en', label: 'common.english' }, { value: 'hi', label: 'common.hindi' }, { value: 'ur', label: 'common.urdu' }], { md: 4 })}
        {select('theme', 'Brightness', [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }], { md: 4 })}
        {select('colorTheme', 'Colour', [
          { value: 'school', label: 'School colour' }, { value: 'blue', label: 'Blue' }, { value: 'purple', label: 'Purple' },
          { value: 'maroon', label: 'Maroon' }, { value: 'green', label: 'Green' }, { value: 'orange', label: 'Orange' },
        ], { md: 4 })}
      </Row>
    </Section>
  );
};

export const NotificationSettings: React.FC = () => {
  const saver = useSaver();
  const [form, setForm] = useState<NotificationPreferences | null>(null);
  const { data, error } = useLoad(() => notificationService.getPreferences(), []);
  useEffect(() => setForm(data || null), [data]);
  const { check } = useFields(form || ({} as NotificationPreferences), (part) => setForm((f) => f && { ...f, ...part }));
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!form) return <Loading />;
  return (
    <Form onSubmit={(e) => { e.preventDefault(); saver.run(() => notificationService.updatePreferences(form)); }}>
      <Section title="Which messages do you want?">
        <Row>
          {check('assignmentReminders', 'Assignments and quizzes')}
          {check('gradeUpdates', 'Marks and results')}
          {check('attendanceAlerts', 'Attendance')}
          {check('feeReminders', 'Fees')}
          {check('systemAnnouncements', 'Announcements and events')}
          {check('emailNotifications', 'Also send by e-mail', 'Only if the school has set up sending e-mail.')}
        </Row>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};
