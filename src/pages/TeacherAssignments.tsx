import React from 'react';
import { WorkPage } from '../components/WorkPage';
import { useLang } from '../contexts/LangContext';

const TYPES = ['HOMEWORK', 'PROJECT', 'PRACTICAL', 'RESEARCH'];

export const TeacherAssignments: React.FC = () => {
  const { t } = useLang();
  return <WorkPage title={t('nav.assignments')} addLabel={t('New assignment')} types={TYPES} emptyText={t('No assignments yet')} />;
};
