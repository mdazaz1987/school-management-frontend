import React, { useState } from 'react';
import { Nav } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { AttendanceRegister } from '../components/AttendanceRegister';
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
  const [view, setView] = useState('take');
  const { data, loading, error } = useLoad(() => teacherService.getMyClasses(), [user?.id]);
  const classId = params.get('classId') || undefined;
  return (
    <Page title={t('nav.attendance')} error={error} loading={loading}>
      {data && (data.length === 0 ? <Empty icon="bi-door-open">{t('No class is assigned to you yet. Ask the school office.')}</Empty> : (
        <>
          <Nav variant="tabs" activeKey={view} onSelect={(k) => setView(k || 'take')} className="mb-3 d-print-none">
            <Nav.Item><Nav.Link eventKey="take">{t('Take attendance')}</Nav.Link></Nav.Item>
            <Nav.Item><Nav.Link eventKey="register">{t('Monthly register')}</Nav.Link></Nav.Item>
          </Nav>
          {view === 'take'
            ? <AttendanceSheet classes={data} initialClassId={classId} initialDate={params.get('date') || undefined} />
            : <AttendanceRegister classes={data} initialClassId={classId} />}
        </>
      ))}
    </Page>
  );
};
