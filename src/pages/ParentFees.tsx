import React from 'react';
import { ChildPage } from '../components/ChildPage';
import { FeeOverview } from '../components/FeeOverview';
import { StudentFacilities } from '../components/StudentFacilities';
import { useLang } from '../contexts/LangContext';

export const ParentFees: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('nav.fees')}>{(child) => <><FeeOverview studentId={child.id} /><div className="mt-4"><StudentFacilities studentId={child.id} /></div></>}</ChildPage>;
};
