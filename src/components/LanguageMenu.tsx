import React from 'react';
import { NavDropdown } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

export const languages = [
  { code: 'en', label: 'common.english' },
  { code: 'hi', label: 'common.hindi' },
  { code: 'ur', label: 'common.urdu' },
] as const;

export const LanguageMenu: React.FC = () => {
  const { lang, setLang, t } = useLang();
  return (
    <NavDropdown
      id="lang-dropdown"
      align="end"
      title={
        <span>
          <i className="bi bi-translate me-2"></i>
          {t(languages.find((l) => l.code === lang)!.label)}
        </span>
      }
    >
      {languages.map((l) => (
        <NavDropdown.Item key={l.code} active={lang === l.code} onClick={() => setLang(l.code)}>
          {t(l.label)}
        </NavDropdown.Item>
      ))}
    </NavDropdown>
  );
};
