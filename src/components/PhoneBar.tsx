import React, { useEffect, useMemo, useState } from 'react';
import { Button, ButtonGroup, Form, Offcanvas } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { getPhoneTabs } from '../navigation/sidebarConfig';
import { languages } from './LanguageMenu';
import { Menu } from './Sidebar';

/** On a phone: the main pages at the bottom of the screen, within reach of the thumb, and "More" for all the rest. */
export const PhoneBar: React.FC = () => {
  const { user, logout } = useAuth();
  const { t, lang, setLang } = useLang();
  const { rules, schools, selectSchool } = useSchool();
  const { pathname } = useLocation();
  const [more, setMore] = useState(false);
  const tabs = useMemo(() => getPhoneTabs(user?.roles, rules), [user?.roles, rules]);
  const active = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
  const close = () => setMore(false);
  useEffect(() => setMore(false), [pathname]);

  return (
    <>
      <nav className="phone-bar d-md-none d-print-none" aria-label={t('Main pages')}>
        {tabs.map((tab) => (
          <Link key={tab.path} to={tab.path} className={active(tab.path) ? 'on' : ''} aria-current={active(tab.path) ? 'page' : undefined}>
            <i className={`bi ${tab.icon}`}></i>
            <span>{t(tab.label)}</span>
          </Link>
        ))}
        <button type="button" className={more ? 'on' : ''} aria-expanded={more} onClick={() => setMore(true)}>
          <i className="bi bi-grid"></i>
          <span>{t('More')}</span>
        </button>
      </nav>
      <Offcanvas show={more} onHide={close} placement="end" className="phone-menu" aria-label={t('Menu')}>
        <Offcanvas.Header closeButton closeLabel={t('Close')}>
          <Offcanvas.Title>{user?.firstName} {user?.lastName}</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          {schools.length > 1 && (
            <Form.Select className="mb-3" aria-label={t('Switch school')} value={user?.schoolId || ''} onChange={(e) => selectSchool(e.target.value)}>
              {!user?.schoolId && <option value="">{t('Switch school')}</option>}
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Form.Select>
          )}
          <Menu onOpen={close} />
          <hr />
          <ButtonGroup className="w-100 mb-2" aria-label={t('Language')}>
            {languages.map((l) => (
              <Button key={l.code} variant={lang === l.code ? 'primary' : 'outline-primary'} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>{t(l.label)}</Button>
            ))}
          </ButtonGroup>
          {[
            { path: '/profile', label: 'Profile', icon: 'bi-person' },
            { path: '/settings?tab=preferences', label: 'Language and look', icon: 'bi-palette' },
            { path: '/contact-support', label: 'Contact the school', icon: 'bi-question-circle' },
          ].map((i) => <Link key={i.path} to={i.path} onClick={close} className="nav-link text-reset"><i className={`bi ${i.icon} me-2`}></i>{t(i.label)}</Link>)}
          <button type="button" className="nav-link text-reset w-100 text-start" onClick={() => logout()}><i className="bi bi-box-arrow-right me-2"></i>{t('Sign out')}</button>
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
};
