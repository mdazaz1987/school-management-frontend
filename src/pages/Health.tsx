import React from 'react';
import { ChildPage } from '../components/ChildPage';
import { HealthDetails } from '../components/HealthDetails';
import { OwnPage } from '../components/OwnPage';
import { useLang } from '../contexts/LangContext';

export const StudentHealth: React.FC = () => <OwnPage title="Health">{(me) => <HealthDetails studentId={me.id} />}</OwnPage>;

export const ParentHealth: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('Health')}>{(child) => <HealthDetails studentId={child.id} />}</ChildPage>;
};
