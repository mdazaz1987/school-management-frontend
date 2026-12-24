import React, { useState } from 'react';
import { Card, Nav } from 'react-bootstrap';
import { AttendanceSheet } from '../components/AttendanceSheet';
import { AttendanceView } from '../components/AttendanceView';
import { Empty, Page } from '../components/Page';
import { StudentPicker } from '../components/StudentPicker';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { classService } from '../services/classService';
import { Student } from '../types';

export const AttendancePage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const [view, setView] = useState('class');
  const [student, setStudent] = useState<Student | null>(null);
  const { data, loading, error } = useLoad(async () => (await classService.getAllClasses()).filter((c) => c.isActive), [user?.schoolId]);
  return (
    <Page title={t('nav.attendance')} error={error} loading={loading}>
      <Nav variant="tabs" activeKey={view} onSelect={(k) => setView(k || 'class')} className="mb-3">
        <Nav.Item><Nav.Link eventKey="class">{t('By class')}</Nav.Link></Nav.Item>
        <Nav.Item><Nav.Link eventKey="student">{t('By student')}</Nav.Link></Nav.Item>
      </Nav>
      {view === 'class' && data && (data.length ? <AttendanceSheet classes={data} /> : <Empty icon="bi-door-open">{t('No classes yet')}</Empty>)}
      {view === 'student' && (
        <>
          <Card className="border-0 shadow-sm mb-3"><Card.Body><StudentPicker value={student} onChange={setStudent} /></Card.Body></Card>
          {student && <AttendanceView key={student.id} studentId={student.id} readOnly />}
        </>
      )}
    </Page>
  );
};
