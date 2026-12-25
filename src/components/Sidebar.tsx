import React, { useEffect, useMemo, useState } from 'react';
import { Button, Nav } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useAuth } from '../contexts/AuthContext';
import { useSchool } from '../contexts/SchoolContext';
import { getSidebar } from '../navigation/sidebarConfig';

export const Sidebar: React.FC = () => {
  const { pathname } = useLocation();
  const { t } = useLang();
  const { user } = useAuth();
  const { rules } = useSchool();
  const messages = rules?.parentMessagesEnabled !== false;
  const items = useMemo(() => getSidebar(user?.roles).filter((i) => messages || i.path !== '/messages'), [user?.roles, messages]);
  const [open, setOpen] = useState(false); // only matters on a phone, where the menu would fill the screen
  useEffect(() => setOpen(false), [pathname]);
  const active = (path: string) => pathname === path || (path !== '/dashboard' && pathname.startsWith(`${path}/`));

  return (
    <div className="sidebar p-2 p-md-3 border-end bg-body-tertiary">
      <Button variant="outline-secondary" className="d-md-none w-100 text-start" aria-expanded={open} aria-controls="side-menu" onClick={() => setOpen(!open)}>
        <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'} me-2`}></i>{t('Menu')}
      </Button>
      <Nav id="side-menu" className={`flex-md-column flex-row flex-wrap d-md-flex ${open ? 'mt-2' : 'd-none'}`}>
        {items.map((item) => (
          <Nav.Link
            key={item.path}
            as={Link}
            to={item.path}
            className={active(item.path) ? 'bg-primary text-white rounded mb-2' : 'mb-2 text-reset'}
          >
            <i className={`bi ${item.icon} me-2`}></i>
            {t(item.label)}
          </Nav.Link>
        ))}
      </Nav>
    </div>
  );
};
