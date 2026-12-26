import React, { useEffect, useState } from 'react';
import { Button, Spinner } from 'react-bootstrap';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { schoolService } from '../services/schoolService';
import { PublicSchool } from '../types';
import { PublicPage } from './PublicPage';

/**
 * Somebody who is signed in opened the login page of a school. For their own school they go on to their account;
 * for another one they are told, or the link would seem to open the wrong school.
 */
export const SignedInElsewhere: React.FC<{ page: string; from: string }> = ({ page, from }) => {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const [asked, setAsked] = useState<PublicSchool | null | undefined>(undefined);

  useEffect(() => {
    schoolService.getPublicBasic(page).then(setAsked).catch(() => setAsked(null));
  }, [page]);

  if (asked === undefined) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;
  if (!asked || asked.id === user?.schoolId) return <Navigate to={from} replace />;
  const name = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email || '';
  return (
    <PublicPage title={asked.name} subtitle={t('You are already signed in as {name}. To sign in to this school, sign out first.', { name })}>
      <div className="d-grid gap-2">
        <Button size="lg" onClick={() => logout(`/s/${encodeURIComponent(page)}`)}>{t('Sign out and open this page')}</Button>
        <Link to={from} className="btn btn-lg btn-outline-secondary">{t('Back to my account')}</Link>
      </div>
    </PublicPage>
  );
};
