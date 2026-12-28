import React from 'react';
import { Nav } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';

const TABS = [['/fees', 'All fees'], ['/fees/student', 'One student'], ['/fees/collection', 'Daily collection'], ['/fees/defaulters', 'Not paid in time'], ['/fees/summary', 'Summary']];

/** The pages of the fee desk. */
export const FeeTabs: React.FC = () => {
  const { t } = useLang();
  const { pathname } = useLocation();
  return (
    <Nav variant="tabs" className="mb-3 d-print-none" activeKey={pathname.startsWith('/fees/student') ? '/fees/student' : pathname}>
      {TABS.map(([path, label]) => <Nav.Item key={path}><Nav.Link as={Link} to={path} eventKey={path}>{t(label)}</Nav.Link></Nav.Item>)}
    </Nav>
  );
};
