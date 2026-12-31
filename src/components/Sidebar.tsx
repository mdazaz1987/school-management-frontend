import React, { useEffect, useMemo, useState } from 'react';
import { Nav } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useAuth } from '../contexts/AuthContext';
import { useSchool } from '../contexts/SchoolContext';
import { getSidebar, isGroup, SidebarItem } from '../navigation/sidebarConfig';

// Kept outside: every page draws its own menu, and a group should stay open from page to page
let lastOpened: string | null = null;

/** The pages a person can open. On a wide screen beside the page, on a phone behind "More" in the bar below it. */
export const Menu: React.FC<{ onOpen?: () => void }> = ({ onOpen }) => {
  const { pathname } = useLocation();
  const { t } = useLang();
  const { user } = useAuth();
  const { rules } = useSchool();
  const entries = useMemo(() => getSidebar(user?.roles, rules), [user?.roles, rules]);
  const active = (path: string) => pathname === path || (path !== '/dashboard' && pathname.startsWith(`${path}/`));
  const current = entries.find((e) => isGroup(e) && e.items.some((i) => active(i.path)))?.label || null;
  const [opened, setOpened] = useState<string | null>(current || lastOpened);
  useEffect(() => {
    if (current) setOpened(current);
  }, [pathname, current]);
  useEffect(() => {
    lastOpened = opened;
  }, [opened]);

  const link = (item: SidebarItem, inGroup = false) => (
    <Nav.Link
      key={item.path}
      as={Link}
      to={item.path}
      onClick={onOpen}
      className={`mb-1 rounded d-flex align-items-center ${inGroup ? 'ms-3 py-1' : ''} ${active(item.path) ? 'bg-primary text-white' : 'text-reset'}`}
    >
      <i className={`bi ${item.icon} me-2`}></i>
      <span>{t(item.label)}</span>
    </Nav.Link>
  );

  return (
    <Nav as="nav" className="flex-column" aria-label={t('Menu')}>
      {entries.map((entry) => {
        if (!isGroup(entry)) return link(entry);
        const shown = opened === entry.label;
        return (
          <div key={entry.label}>
            <button
              type="button"
              className={`nav-link w-100 text-start text-reset mb-1 d-flex align-items-center ${current === entry.label ? 'fw-semibold' : ''}`}
              aria-expanded={shown}
              onClick={() => setOpened(shown ? null : entry.label)}
            >
              <i className={`bi ${entry.icon} me-2`}></i>
              <span className="flex-grow-1">{t(entry.label)}</span>
              <i className={`bi ${shown ? 'bi-chevron-up' : 'bi-chevron-down'} small ms-2`}></i>
            </button>
            {shown && entry.items.map((item) => link(item, true))}
          </div>
        );
      })}
    </Nav>
  );
};

export const Sidebar: React.FC = () => (
  <div className="sidebar p-3 border-end bg-body-tertiary d-none d-md-block"><Menu /></div>
);
