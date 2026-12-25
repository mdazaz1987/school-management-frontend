import React from 'react';
import { Button, Card } from 'react-bootstrap';
import { Page } from '../components/Page';
import { TimetableGrid } from '../components/TimetableGrid';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { teacherService } from '../services/teacherService';

export const TeacherTimetable: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { data, loading, error } = useLoad(() => teacherService.getTimetable(), [user?.id]);
  return (
    <Page
      title={t('nav.my_timetable')}
      subtitle={data ? t('{count} lessons per week', { count: data.length }) : ''}
      actions={!!data?.length && <Button variant="outline-secondary" onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>}
      error={error}
      loading={loading}
    >
      <Card className="border-0 shadow-sm"><TimetableGrid entries={(data || []).map((p) => ({ ...p, teacherName: undefined }))} /></Card>
    </Page>
  );
};
