import React, { ReactNode, useState } from 'react';
import { Alert, Button, Card, Col, Form, InputGroup, ListGroup, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarWidget } from '../components/CalendarWidget';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { Empty, Loading, Page, StatCard } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { feeAccountsService } from '../services/feeAccountsService';
import { feeService } from '../services/feeService';
import { leaveService } from '../services/leaveService';
import { payrollService } from '../services/payrollService';
import { studentService } from '../services/studentService';
import { Student } from '../types';
import { cancelRequests, moneyIn, sumOf } from '../utils/feeAccounts';
import { pageIsOn } from '../utils/features';
import { formatDate, formatMonth, fullName } from '../utils/format';

const SHOWN = 6;

const ListCard: React.FC<{ title: string; to: string; more?: number; empty: string; icon: string; children: ReactNode[] }> = ({ title, to, more = 0, empty, icon, children }) => {
  const { t } = useLang();
  return (
    <Card className="border-0 shadow-sm h-100">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <h5 className="mb-0">{t(title)}</h5>
        <Link to={to} className="small">{t('View all')}</Link>
      </Card.Header>
      {children.length === 0 ? <Empty icon={icon}>{t(empty)}</Empty> : (
        <ListGroup variant="flush">
          {children}
          {more > 0 && <ListGroup.Item className="text-muted small">{t('and {count} more', { count: more })}</ListGroup.Item>}
        </ListGroup>
      )}
    </Card>
  );
};

/** What came in, and whom to call about the fees. */
const FeeDesk: React.FC = () => {
  const { t } = useLang();
  const { money, today } = useSchool();
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(async () => {
    const [fees, late] = await Promise.all([feeService.list(), feeAccountsService.defaulters()]);
    return { income: moneyIn(fees), asked: cancelRequests(fees), late: late.sort((a, b) => b.amount + b.fine - a.amount - a.fine) };
  }, []);
  if (error) return <Alert variant="danger">{t(error)}</Alert>;
  if (loading && !data) return <Loading />;
  if (!data) return null;
  const cameIn = (from: string) => money(sumOf(data.income.filter((p) => p.date.startsWith(from)), (p) => p.amount));
  return (
    <>
      {data.asked.length > 0 && (
        <Alert variant="warning">
          {t('The school admin has been asked to cancel these payments.')}
          {data.asked.map(({ fee, payment }) => (
            <div key={`${fee.id} ${payment.receiptNumber}`}><Link to={`/fees/${fee.id}/receipt`}>{[payment.receiptNumber, fee.studentName].filter(Boolean).join(' • ')}</Link></div>
          ))}
        </Alert>
      )}
      <Row className="g-3 mb-4">
        <Col xs={6} md={4}><StatCard label={t('Received today')} value={cameIn(today)} icon="bi-cash-coin" color="success" onClick={() => navigate('/fees/collection')} /></Col>
        <Col xs={6} md={4}><StatCard label={t('Received this month')} value={cameIn(today.slice(0, 7))} icon="bi-calendar-month" color="success" onClick={() => navigate('/fees/summary')} /></Col>
        <Col xs={6} md={4}><StatCard label={t('Late already')} value={money(sumOf(data.late, (s) => s.amount + s.fine))} icon="bi-exclamation-circle" color="danger" onClick={() => navigate('/fees/defaulters')} /></Col>
      </Row>
      <div className="mb-4">
        <ListCard title="Students late with the fees" to="/fees/defaulters" more={data.late.length - SHOWN} empty="Nobody is late with the fees" icon="bi-emoji-smile">
          {data.late.slice(0, SHOWN).map((s) => (
            <ListGroup.Item key={s.studentId} className="d-flex justify-content-between align-items-center gap-2">
              <div>
                <Link to={`/fees/student/${s.studentId}`}>{s.studentName || '-'}</Link> <span className="text-muted">{s.className}</span>
                <div className="small text-muted">{t('Unpaid since')} {formatDate(s.since)}</div>
              </div>
              <div className="text-end">
                <strong>{money(s.amount + s.fine)}</strong>
                {s.phone && <div className="small"><a href={`tel:${s.phone}`}><i className="bi bi-telephone me-1"></i>{s.phone}</a></div>}
              </div>
            </ListGroup.Item>
          ))}
        </ListCard>
      </div>
    </>
  );
};

/** What is still needed to reach the family and to put the student into a class. */
const missing = (s: Student) => [
  !s.classId && 'no class',
  ![s.phone, s.parentInfo?.fatherPhone, s.parentInfo?.motherPhone, s.parentInfo?.guardianPhone].some(Boolean) && 'no phone number',
].filter((m): m is string => !!m);

/** Who was admitted lately, and whose details are not complete. */
const AdmissionDesk: React.FC = () => {
  const { t } = useLang();
  const { today } = useSchool();
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(() => studentService.list({ page: 0, size: 2000, active: true, sort: 'createdAt,desc' }), []);
  if (error) return <Alert variant="danger">{t(error)}</Alert>;
  if (loading && !data) return <Loading />;
  if (!data) return null;
  const unfinished = data.content.filter((s) => missing(s).length > 0);
  const admitted = data.content.filter((s) => (s.admissionDate || s.createdAt || '').startsWith(today.slice(0, 7))).length;
  return (
    <>
      <Row className="g-3 mb-4">
        <Col xs={6} md={4}><StatCard label={t('nav.students')} value={data.totalElements} icon="bi-people" onClick={() => navigate('/students')} /></Col>
        <Col xs={6} md={4}><StatCard label={t('New this month')} value={admitted} icon="bi-person-plus" color="success" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Details still missing')} value={unfinished.length} icon="bi-exclamation-circle" color="warning" /></Col>
      </Row>
      <Row className="g-3 mb-4">
        <Col lg={6}>
          <ListCard title="New students" to="/students" empty="No students" icon="bi-people">
            {data.content.slice(0, SHOWN).map((s) => (
              <ListGroup.Item key={s.id} className="d-flex justify-content-between align-items-center gap-2">
                <div><Link to={`/students/${s.id}`}>{fullName(s)}</Link> <span className="text-muted">{s.className}</span><div className="small text-muted">{s.admissionNumber}</div></div>
                <span className="small text-muted text-nowrap">{formatDate(s.admissionDate || s.createdAt)}</span>
              </ListGroup.Item>
            ))}
          </ListCard>
        </Col>
        <Col lg={6}>
          <ListCard title="Details still missing" to="/students" more={unfinished.length - SHOWN} empty="No details are missing" icon="bi-check2-circle">
            {unfinished.slice(0, SHOWN).map((s) => (
              <ListGroup.Item key={s.id} className="d-flex justify-content-between align-items-center gap-2">
                <div>{fullName(s)} <span className="text-muted">{s.className}</span><div className="small text-muted">{missing(s).map((m) => t(m)).join(', ')}</div></div>
                <Button size="sm" variant="outline-primary" onClick={() => navigate(`/students/${s.id}/edit`)}>{t('Edit')}</Button>
              </ListGroup.Item>
            ))}
          </ListCard>
        </Col>
      </Row>
    </>
  );
};

/** Leave to decide, who is away, and the salaries of the month. */
const StaffDesk: React.FC = () => {
  const { t } = useLang();
  const { money, rules, today } = useSchool();
  const navigate = useNavigate();
  const [version, setVersion] = useState(0);
  const month = today.slice(0, 7);
  const withSalaries = pageIsOn(rules, '/payroll');
  const { data, loading, error } = useLoad(async () => {
    const [leave, slips] = await Promise.all([leaveService.adminTeachers.all(), withSalaries ? payrollService.month(month) : []]);
    return { away: leave.filter((l) => l.status === 'ADMIN_APPROVED' && l.startDate <= today && l.endDate >= today), slips };
  }, [version, withSalaries, month, today]);
  const open = data?.slips.filter((s) => !s.paid) || [];
  const noAmount = open.filter((s) => !s.salary).length;
  return (
    <>
      <LeaveApprovals title={t('Leave of teachers')} service={leaveService.adminTeachers} onDecided={() => setVersion((v) => v + 1)} />
      {error && <Alert variant="danger">{t(error)}</Alert>}
      {loading && !data ? <Loading /> : data && (
        <>
          {withSalaries && (
            <Row className="g-3 mb-4">
              <Col xs={6} md={4}><StatCard label={`${t('Still to pay')} (${formatMonth(month)})`} value={money(sumOf(open, (s) => Math.max(0, s.net)))} icon="bi-hourglass" color="warning" onClick={() => navigate('/payroll')} /></Col>
              <Col xs={6} md={4}><StatCard label={t('Paid')} value={money(sumOf(data.slips.filter((s) => s.paid), (s) => s.net))} icon="bi-check-circle" color="success" onClick={() => navigate('/payroll')} /></Col>
              <Col xs={6} md={4}><StatCard label={t('Teachers without a salary amount')} value={noAmount} icon="bi-exclamation-circle" color="danger" onClick={() => navigate('/payroll')} /></Col>
            </Row>
          )}
          <div className="mb-4">
            <ListCard title="On leave today" to="/staff/leave" empty="Nobody is on leave today" icon="bi-person-check">
              {data.away.map((l) => (
                <ListGroup.Item key={l.id} className="d-flex justify-content-between gap-2">
                  <span>{l.teacherName}</span><span className="small text-muted">{t('To')} {formatDate(l.endDate)}</span>
                </ListGroup.Item>
              ))}
            </ListCard>
          </div>
        </>
      )}
    </>
  );
};

/** The first page of the accountant, the receptionist and HR. Somebody who does several of these sees each part. */
export const DeskDashboard: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { school } = useSchool();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  return (
    <Page
      title={t('Welcome, {name}', { name: user?.firstName || '' })}
      subtitle={school?.name}
      actions={
        <>
          {hasRole('ACCOUNTANT') && <Button onClick={() => navigate('/fees/student')}><i className="bi bi-cash-coin me-2"></i>{t('Take a payment')}</Button>}
          {hasRole('ACCOUNTANT') && <Button variant="outline-primary" onClick={() => navigate('/fees/new')}><i className="bi bi-plus-lg me-2"></i>{t('New fee')}</Button>}
          {hasRole('RECEPTIONIST') && <Button onClick={() => navigate('/students/new')}><i className="bi bi-person-plus me-2"></i>{t('Add a student')}</Button>}
        </>
      }
    >
      {hasRole('RECEPTIONIST') && (
        <Form className="mb-4" onSubmit={(e) => { e.preventDefault(); navigate(`/students?q=${encodeURIComponent(name.trim())}`); }}>
          <InputGroup>
            <Form.Control type="search" aria-label={t('Search')} placeholder={t('Name or admission number')} value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" variant="outline-primary">{t('Search')}</Button>
          </InputGroup>
        </Form>
      )}
      {hasRole('ACCOUNTANT') && <FeeDesk />}
      {hasRole('RECEPTIONIST') && <AdmissionDesk />}
      {hasRole('HR') && <StaffDesk />}
      <CalendarWidget limit={3} />
    </Page>
  );
};
