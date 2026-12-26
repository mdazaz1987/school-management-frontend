import React from 'react';
import { AttendanceView } from '../components/AttendanceView';
import { ChildPage } from '../components/ChildPage';
import { useLang } from '../contexts/LangContext';

export const ParentAttendance: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('nav.attendance')}>{(child) => <AttendanceView studentId={child.id} />}</ChildPage>;
};
