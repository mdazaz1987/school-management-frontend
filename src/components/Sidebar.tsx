import React, { useMemo } from 'react';
import { Nav } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useAuth } from '../contexts/AuthContext';
import { getSidebar } from '../navigation/sidebarConfig';

export const Sidebar: React.FC = () => {
  const { pathname } = useLocation();
  const { t } = useLang();
  const { user } = useAuth();
  const items = useMemo(() => getSidebar(user?.roles), [user?.roles]);
  const active = (path: string) => pathname === path || (path !== '/dashboard' && pathname.startsWith(`${path}/`));

  return (
    <div className="sidebar p-3 border-end bg-body-tertiary">
      <Nav className="flex-md-column flex-row flex-wrap">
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
