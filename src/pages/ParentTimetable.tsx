import React from 'react';
import { Alert, Button, Card } from 'react-bootstrap';
import { ChildPage } from '../components/ChildPage';
import { Loading } from '../components/Page';
import { TimetableGrid } from '../components/TimetableGrid';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { studentService } from '../services/studentService';

const Timetable: React.FC<{ childId: string }> = ({ childId }) => {
  const { t } = useLang();
  const { data, loading, error } = useLoad(() => studentService.getTimetable(childId), [childId]);
  if (loading) return <Loading />;
  if (error) return <Alert variant="danger">{error}</Alert>;
  return (
    <>
      {!!data?.entries.length && (
        <div className="text-end mb-3 d-print-none">
          <Button variant="outline-secondary" onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
        </div>
      )}
      <Card className="border-0 shadow-sm"><TimetableGrid entries={data?.entries || []} /></Card>
    </>
  );
};

export const ParentTimetable: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('nav.timetable')}>{(child) => <Timetable childId={child.id} />}</ChildPage>;
};
