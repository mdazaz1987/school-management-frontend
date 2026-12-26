import React, { useEffect, useMemo, useState } from 'react';
import { Button, Nav } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useAuth } from '../contexts/AuthContext';
import { useSchool } from '../contexts/SchoolContext';
import { getSidebar, isGroup, SidebarItem } from '../navigation/sidebarConfig';

// Kept outside: every page draws its own menu, and a group should stay open from page to page
let lastOpened: string | null = null;

export const Sidebar: React.FC = () => {
  const { pathname } = useLocation();
  const { t } = useLang();
  const { user } = useAuth();
  const { rules } = useSchool();
  const entries = useMemo(() => getSidebar(user?.roles, rules), [user?.roles, rules]);
  const [open, setOpen] = useState(false); // only matters on a phone, where the menu would fill the screen
  const active = (path: string) => pathname === path || (path !== '/dashboard' && pathname.startsWith(`${path}/`));
  const current = entries.find((e) => isGroup(e) && e.items.some((i) => active(i.path)))?.label || null;
  const [opened, setOpened] = useState<string | null>(current || lastOpened);
  useEffect(() => {
    setOpen(false);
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
      className={`mb-1 rounded d-flex align-items-center ${inGroup ? 'ms-3 py-1' : ''} ${active(item.path) ? 'bg-primary text-white' : 'text-reset'}`}
    >
      <i className={`bi ${item.icon} me-2`}></i>
      <span>{t(item.label)}</span>
    </Nav.Link>
  );

  return (
    <div className="sidebar p-2 p-md-3 border-end bg-body-tertiary">
      <Button variant="outline-secondary" className="d-md-none w-100 text-start" aria-expanded={open} aria-controls="side-menu" onClick={() => setOpen(!open)}>
        <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'} me-2`}></i>{t('Menu')}
      </Button>
      <Nav id="side-menu" className={`flex-column d-md-flex ${open ? 'mt-2' : 'd-none'}`}>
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
    </div>
  );
};
