import React, { useState } from 'react';
import { Card, Nav } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { AttendanceDay } from '../components/AttendanceDay';
import { AttendanceRegister } from '../components/AttendanceRegister';
import { AttendanceSheet } from '../components/AttendanceSheet';
import { AttendanceView } from '../components/AttendanceView';
import { Empty, Page } from '../components/Page';
import { StudentPicker } from '../components/StudentPicker';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { classService } from '../services/classService';
import { Student } from '../types';

const VIEWS = [['day', 'Whole school'], ['class', 'By class'], ['register', 'Monthly register'], ['student', 'By student']];

export const AttendancePage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { today } = useSchool();
  // In the address, so that going back from a class returns to the day it was opened from
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || 'day';
  const date = params.get('date') || today;
  const [student, setStudent] = useState<Student | null>(null);
  const { data, loading, error } = useLoad(() => classService.getAllClasses(), [user?.schoolId]);
  const classes = (data || []).filter((c) => c.isActive);
  const none = <Empty icon="bi-door-open">{t('No classes yet')}</Empty>;
  return (
    <Page title={t('nav.attendance')} error={error} loading={loading}>
      <Nav variant="tabs" activeKey={view} onSelect={(k) => setParams({ view: k || 'day' })} className="mb-3 d-print-none">
        {VIEWS.map(([key, label]) => <Nav.Item key={key}><Nav.Link eventKey={key}>{t(label)}</Nav.Link></Nav.Item>)}
      </Nav>
      {view === 'day' && (
        <AttendanceDay
          key={user?.schoolId}
          date={date}
          onDate={(d) => setParams({ view: 'day', date: d }, { replace: true })}
          onOpenClass={(classId) => setParams({ view: 'class', classId, date })}
        />
      )}
      {view === 'class' && data && (classes.length ? <AttendanceSheet classes={classes} initialClassId={params.get('classId') || undefined} initialDate={date} /> : none)}
      {view === 'register' && data && (data.length ? <AttendanceRegister classes={data} /> : none)}
      {view === 'student' && (
        <>
          <Card className="border-0 shadow-sm mb-3"><Card.Body><StudentPicker value={student} onChange={setStudent} /></Card.Body></Card>
          {student && <AttendanceView key={student.id} studentId={student.id} readOnly />}
        </>
      )}
    </Page>
  );
};
