import React from 'react';
import { WorkPage } from '../components/WorkPage';
import { useLang } from '../contexts/LangContext';

const TYPES = ['PRESENTATION'];

export const TeacherStudyMaterials: React.FC = () => {
  const { t } = useLang();
  return <WorkPage material title={t('nav.study_materials')} addLabel={t('Share study material')} types={TYPES} emptyText={t('No study material yet')} />;
};
