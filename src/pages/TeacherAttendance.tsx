import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { AttendanceSheet } from '../components/AttendanceSheet';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { teacherService } from '../services/teacherService';

export const TeacherAttendance: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const [params] = useSearchParams();
  const { data, loading, error } = useLoad(() => teacherService.getMyClasses(), [user?.id]);
  return (
    <Page title={t('nav.attendance')} error={error} loading={loading}>
      {data && (data.length === 0
        ? <Empty icon="bi-door-open">{t('No class is assigned to you yet. Ask the school office.')}</Empty>
        : <AttendanceSheet classes={data} initialClassId={params.get('classId') || undefined} initialDate={params.get('date') || undefined} />)}
    </Page>
  );
};
