import React, { ReactNode, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { adminService } from '../services/adminService';
import { reportService } from '../services/reportService';
import { schoolService } from '../services/schoolService';
import { subjectService } from '../services/subjectService';
import { formatPercent } from '../utils/format';
import { Empty, Loading, StatCard } from './Page';

/** Asked once at the start; later it is changed in Settings, under Features. */
const FacilityQuestion: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { rules, reload } = useSchool();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = async (part: { hostelEnabled?: boolean; transportEnabled?: boolean }) => {
    setBusy(true);
    setError('');
    try {
      await schoolService.updateConfiguration(user!.schoolId!, { configuration: part });
      await reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="my-3">
      <div className="mb-1">{t('What does your school have? You can change it later in Settings.')}</div>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form.Check inline type="switch" id="has-hostel" disabled={busy || !rules} label={t('Hostel')} checked={!!rules?.hostelEnabled} onChange={(e) => set({ hostelEnabled: e.target.checked })} />
      <Form.Check inline type="switch" id="has-transport" disabled={busy || !rules} label={t('Transport')} checked={!!rules?.transportEnabled} onChange={(e) => set({ transportEnabled: e.target.checked })} />
    </div>
  );
};

/** The whole school at a glance, for the office and the principal. What is put inside stands next to the fees. */
export const SchoolNumbers: React.FC<{ children?: ReactNode }> = ({ children }) => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { money, rules } = useSchool();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const { data, loading, error } = useLoad(async () => {
    const [stats, attendance, subjects, finance] = await Promise.all([
      adminService.getSystemStats(),
      adminService.getTodayAttendance(),
      subjectService.getAllSubjects(),
      reportService.get('finance-summary', {}),
    ]);
    return { stats, attendance, subjects: subjects.filter((s) => s.isActive).length, finance };
  }, [user?.schoolId]);
  const a = data?.attendance;
  const there = a ? a.present + a.late + a.half_day : 0;

  if (error) return <Alert variant="danger">{error}</Alert>;
  if (loading && !data) return <Loading />;
  if (!data) return null;
  return (
    <>
      {office && data.stats.totalStudents === 0 && (
        <Card className="border-primary mb-4">
          <Card.Body>
            <h5>{t('First steps for your school')}</h5>
            <FacilityQuestion />
            <ol className="mb-0 ps-3">
              {([
                ['Choose the classes and sections', () => navigate('/classes', { state: { choose: true } }), data.stats.totalClasses],
                ['Choose the subjects of each class', () => navigate('/subjects', { state: { choose: true } }), data.subjects],
                ...(rules?.hostelEnabled ? [['Set up the hostel: rooms, fee and rules', () => navigate('/hostels'), 0]] : []),
                ...(rules?.transportEnabled ? [['Set the transport charges', () => navigate('/transport'), rules.transportCharges.length]] : []),
                ['Add the teachers', () => navigate('/teachers/new'), data.stats.totalTeachers],
                ['Add the students', () => navigate('/students/new'), 0],
              ] as [string, () => void, number][]).map(([label, open, count]) => (
                <li key={label} className="mt-2">
                  <Button variant="link" className="p-0 align-baseline" onClick={open}>{t(label)}</Button>
                  {count > 0 && <span className="text-muted ms-2">({count})</span>}
                </li>
              ))}
            </ol>
          </Card.Body>
        </Card>
      )}
      <Row className="g-3 mb-4">
        <Col sm={6} xl={3}><StatCard label={t('nav.students')} value={data.stats.totalStudents} icon="bi-people" onClick={() => navigate('/students')} /></Col>
        <Col sm={6} xl={3}><StatCard label={t('nav.teachers')} value={data.stats.totalTeachers} icon="bi-person-badge" color="success" onClick={() => navigate('/teachers')} /></Col>
        <Col sm={6} xl={3}><StatCard label={t('nav.classes')} value={data.stats.totalClasses} icon="bi-door-open" color="info" onClick={() => navigate('/classes')} /></Col>
        <Col sm={6} xl={3}><StatCard label={t('nav.subjects')} value={data.subjects} icon="bi-book" color="warning" onClick={office ? () => navigate('/subjects') : undefined} /></Col>
      </Row>
      <Row className="g-3 mb-4">
        <Col lg>
          <Card className="border-0 shadow-sm h-100" role="button" onClick={() => navigate('/attendance')}>
            <Card.Header className="bg-white"><h5 className="mb-0">{t('Attendance today')}</h5></Card.Header>
            {!a?.marked ? <Empty icon="bi-calendar-check">{t('Nobody has taken attendance yet today')}</Empty> : (
              <Card.Body>
                <h3>{formatPercent((there * 100) / a.marked)}</h3>
                <div>{t('Present')}: {a.present} • {t('Absent')}: {a.absent} • {t('Late')}: {a.late}</div>
                <div className="text-muted small">{t('{marked} of {total} students marked', { marked: a.marked, total: a.totalStudents })}</div>
              </Card.Body>
            )}
          </Card>
        </Col>
        <Col lg>
          <Card className="border-0 shadow-sm h-100" role="button" onClick={() => navigate('/fees')}>
            <Card.Header className="bg-white"><h5 className="mb-0">{t('Fees this month')}</h5></Card.Header>
            <Card.Body>
              <h3>{money(data.finance.paid)}</h3>
              <div className="text-muted">{t('received')}</div>
              <div className="mt-2">{t('Still open')}: <strong>{money(data.finance.outstanding)}</strong></div>
            </Card.Body>
          </Card>
        </Col>
        {children && <Col lg>{children}</Col>}
      </Row>
    </>
  );
};
