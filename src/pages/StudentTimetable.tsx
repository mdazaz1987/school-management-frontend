import React from 'react';
import { Button, Card } from 'react-bootstrap';
import { Page } from '../components/Page';
import { TimetableGrid } from '../components/TimetableGrid';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import apiService from '../services/api';
import { studentService } from '../services/studentService';

export const StudentTimetable: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { data, loading, error } = useLoad(async () => {
    const me = await studentService.getMe();
    const timetable = await apiService.get<any>(`/students/${me.id}/portal/timetable`).catch((e) => {
      if (e?.response?.status === 404) return null;
      throw e;
    });
    return { className: me.className, year: timetable?.academicYear, entries: timetable?.entries || [] };
  }, [user?.id]);

  return (
    <Page
      title={t('nav.timetable')}
      subtitle={[data?.className, data?.year].filter(Boolean).join(' • ')}
      actions={!!data?.entries.length && <Button variant="outline-secondary" onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>}
      error={error}
      loading={loading}
    >
      <Card className="border-0 shadow-sm"><TimetableGrid entries={data?.entries || []} /></Card>
    </Page>
  );
};
