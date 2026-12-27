import React from 'react';
import { AttendanceTab, AttendanceView } from '../components/AttendanceView';
import { ChildPage } from '../components/ChildPage';
import { useLang } from '../contexts/LangContext';
import { leaveService } from '../services/leaveService';

/** The attendance of a child, with its leave. "Leave" in the menu opens it at the leave. */
export const ParentAttendance: React.FC<{ tab?: AttendanceTab }> = ({ tab }) => {
  const { t } = useLang();
  return (
    <ChildPage title={t(tab === 'leave' ? 'Leave' : 'nav.attendance')}>
      {(child) => <AttendanceView studentId={child.id} leave={leaveService.ofChild(child.id)} asParent firstTab={tab} />}
    </ChildPage>
  );
};
