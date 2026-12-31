import React from 'react';
import { Nav } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { AlertSettings } from './settings/AlertSettings';
import { BackupSettings } from './settings/BackupSettings';
import { NotificationSettings, PasswordSettings, PreferenceSettings } from './settings/PersonalSettings';
import { SchoolSettings } from './settings/SchoolSettings';
import { EmailSettings, InstallationSettings } from './settings/SystemSettings';

interface Tab {
  key: string;
  label: string;
  content: React.ReactElement;
}

const PERSONAL: Tab[] = [
  { key: 'security', label: 'Password', content: <PasswordSettings /> },
  { key: 'notifications', label: 'nav.notifications', content: <NotificationSettings /> },
  { key: 'preferences', label: 'Language and look', content: <PreferenceSettings /> },
];
const OFFICE: Tab[] = [
  { key: 'school', label: 'School profile', content: <SchoolSettings part="school" /> },
  { key: 'features', label: 'Features', content: <SchoolSettings part="features" /> },
  { key: 'academic', label: 'Year and grades', content: <SchoolSettings part="academic" /> },
  { key: 'admission', label: 'Admission', content: <SchoolSettings part="admission" /> },
  { key: 'logins', label: 'Parent and student logins', content: <SchoolSettings part="logins" /> },
  { key: 'days', label: 'Days and attendance', content: <SchoolSettings part="days" /> },
  { key: 'fees', label: 'Fees and payment', content: <SchoolSettings part="fees" /> },
  { key: 'office', label: 'Numbers and principal', content: <SchoolSettings part="office" /> },
  { key: 'documents', label: 'Documents', content: <SchoolSettings part="documents" /> },
  { key: 'email', label: 'E-mail', content: <EmailSettings /> },
  { key: 'alerts', label: 'WhatsApp and SMS', content: <AlertSettings /> },
  { key: 'installation', label: 'Installation', content: <InstallationSettings /> },
];

const SUPER: Tab[] = [
  { key: 'backups', label: 'Backups', content: <BackupSettings /> },
];

export const Settings: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const tabs = hasRole('SUPER_ADMIN') ? [...OFFICE, ...SUPER, ...PERSONAL]
    : hasRole('ADMIN', 'SCHOOL_ADMIN') ? [...OFFICE, ...PERSONAL] : PERSONAL;
  const active = tabs.find((x) => x.key === params.get('tab')) || tabs[0];
  return (
    <Page title={t('nav.settings')}>
      <Nav variant="tabs" className="mb-4" activeKey={active.key} onSelect={(k) => setParams({ tab: k || '' }, { replace: true })}>
        {tabs.map((x) => <Nav.Item key={x.key}><Nav.Link eventKey={x.key}>{t(x.label)}</Nav.Link></Nav.Item>)}
      </Nav>
      {/* The key drops what was typed for one school when another is chosen */}
      <React.Fragment key={`${user?.schoolId}-${active.key}`}>{active.content}</React.Fragment>
    </Page>
  );
};
