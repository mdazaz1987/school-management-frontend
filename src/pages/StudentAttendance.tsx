import React from 'react';
import { AttendanceView } from '../components/AttendanceView';
import { Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { leaveService } from '../services/leaveService';
import { studentService } from '../services/studentService';

export const StudentAttendance: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { data, loading, error } = useLoad(() => studentService.getMe(), [user?.id]);
  return (
    <Page title={t('nav.my_attendance')} error={error} loading={loading}>
      {data && <AttendanceView studentId={data.id} leave={leaveService.student} />}
    </Page>
  );
};
