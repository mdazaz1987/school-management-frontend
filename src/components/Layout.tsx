import React, { ReactNode } from 'react';
import { Container, Navbar, Nav, NavDropdown } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ColorTheme, useTheme } from '../contexts/ThemeContext';
import { NotificationBell } from './NotificationBell';
import { PhoneBar } from './PhoneBar';
import { Avatar } from './Avatar';
import { LanguageMenu } from './LanguageMenu';
import { useSchool } from '../contexts/SchoolContext';
import { useLang } from '../contexts/LangContext';
import { resolveUrl } from '../services/api';
import { profileService } from '../services/profileService';

const colors: { key: ColorTheme; label: string; color: string }[] = [
  { key: 'school', label: 'School colour', color: 'var(--school-color, #0d6efd)' },
  { key: 'blue', label: 'Blue', color: '#0d6efd' },
  { key: 'purple', label: 'Purple', color: '#6f42c1' },
  { key: 'maroon', label: 'Maroon', color: '#800020' },
  { key: 'green', label: 'Green', color: '#198754' },
  { key: 'orange', label: 'Orange', color: '#fd7e14' },
];

const modes = [
  { key: 'light', label: 'Light', icon: 'bi-brightness-high' },
  { key: 'dark', label: 'Dark', icon: 'bi-moon-stars' },
  { key: 'system', label: 'System', icon: 'bi-circle-half' },
] as const;

export const Layout: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, setTheme, effectiveTheme, colorTheme, setColorTheme } = useTheme();
  const { school, appName, schools, selectSchool } = useSchool();
  const { t } = useLang();

  return (
    <div>
      <Navbar className="navbar-primary mb-md-3 d-print-none" variant="dark" expand="md">
        <Container fluid>
          <Navbar.Brand as={Link} to="/dashboard" className="d-flex align-items-center gap-2 flex-shrink-1" style={{ minWidth: 0 }}>
            {school?.logo ? (
              <img src={resolveUrl(school.logo)} alt="" style={{ height: 32 }} />
            ) : (
              <i className="bi bi-mortarboard-fill"></i>
            )}
            <span className="text-truncate">{appName}</span>
          </Navbar.Brand>
          <div className="d-flex align-items-center ms-auto">
            <Nav className="d-none d-md-flex align-items-center order-1">
              {schools.length > 1 && (
                <NavDropdown
                  id="school-dropdown"
                  align="end"
                  title={<span><i className="bi bi-buildings me-2"></i>{t('Switch school')}</span>}
                >
                  {schools.map((s) => (
                    <NavDropdown.Item key={s.id} active={s.id === user?.schoolId} onClick={() => selectSchool(s.id)}>
                      {s.name}
                    </NavDropdown.Item>
                  ))}
                </NavDropdown>
              )}
              <LanguageMenu />
              <NavDropdown
                id="theme-dropdown"
                align="end"
                title={
                  <span>
                    <i className={`bi ${effectiveTheme === 'dark' ? 'bi-moon-stars' : 'bi-brightness-high'} me-2`}></i>
                    {t('common.theme')}
                  </span>
                }
              >
                {modes.map((m) => (
                  <NavDropdown.Item key={m.key} active={theme === m.key} onClick={() => setTheme(m.key)}>
                    <i className={`bi ${m.icon} me-2`}></i>
                    {t(m.label)}
                  </NavDropdown.Item>
                ))}
                <NavDropdown.Divider />
                {colors.map((c) => (
                  <NavDropdown.Item key={c.key} active={colorTheme === c.key} onClick={() => setColorTheme(c.key)}>
                    <i className="bi bi-circle-fill me-2" style={{ color: c.color }}></i>
                    {t(c.label)}
                  </NavDropdown.Item>
                ))}
              </NavDropdown>
              <NavDropdown
                id="user-dropdown"
                align="end"
                title={
                  <span className="d-inline-flex align-items-center gap-2">
                    <Avatar src={profileService.getPhotoUrl(user?.profilePhoto)} size={28} />
                    <span>{user?.firstName} {user?.lastName}</span>
                  </span>
                }
              >
                <NavDropdown.Item as={Link} to="/profile">
                  <i className="bi bi-person me-2"></i>
                  {t('Profile')}
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/settings">
                  <i className="bi bi-gear me-2"></i>
                  {t('nav.settings')}
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/contact-support">
                  <i className="bi bi-question-circle me-2"></i>
                  {t('Contact the school')}
                </NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={() => logout()}>
                  <i className="bi bi-box-arrow-right me-2"></i>
                  {t('Sign out')}
                </NavDropdown.Item>
              </NavDropdown>
            </Nav>
            <NotificationBell />
          </div>
        </Container>
      </Navbar>
      <Container fluid className="page-body">{children}</Container>
      <PhoneBar />
    </div>
  );
};
