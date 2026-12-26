import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { studentService } from '../services/studentService';
import { Student } from '../types';
import { Page } from './Page';

/** A page of the signed-in student about themselves; ChildPage is the same for parents. */
export const OwnPage: React.FC<{ title: string; children: (me: Student) => React.ReactNode }> = ({ title, children }) => {
  const { user } = useAuth();
  const { t } = useLang();
  const { data, loading, error } = useLoad(() => studentService.getMe(), [user?.id]);
  return <Page title={t(title)} error={error} loading={loading}>{data && children(data)}</Page>;
};
