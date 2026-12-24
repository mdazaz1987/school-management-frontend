import React from 'react';
import { ChildPage } from '../components/ChildPage';
import { FeeOverview } from '../components/FeeOverview';
import { useLang } from '../contexts/LangContext';

export const ParentFees: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('nav.fees')}>{(child) => <FeeOverview studentId={child.id} />}</ChildPage>;
};
