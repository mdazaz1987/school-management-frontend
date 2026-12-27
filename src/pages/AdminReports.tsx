import React, { useState } from 'react';
import { Button, Card, Col, Form, Nav, Row, Table } from 'react-bootstrap';
import { Page, StatCard } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { Report, ReportParams, reportService } from '../services/reportService';
import { teacherService } from '../services/teacherService';
import { classChoices, formatPercent, fullName, readable } from '../utils/format';

export const AdminReports: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { money } = useSchool();
  const [report, setReport] = useState<Report>('class-stats');
  const [params, setParams] = useState<ReportParams>({});
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const { data, loading, error, setError } = useLoad(async () => {
    const [classes, teachers] = await Promise.all([classService.getAllClasses(), teacherService.list()]);
    return { classes, teachers };
  }, [user?.schoolId]);

  const set = (part: Partial<ReportParams>) => {
    setResult(null);
    setParams((p) => ({ ...p, ...part }));
  };
  const query: ReportParams = {
    from: params.from || undefined,
    to: params.to || undefined,
    ...(report === 'class-stats' ? { classId: params.classId } : report === 'teacher-stats' ? { teacherId: params.teacherId } : {}),
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const cards: [string, React.ReactNode, string][] = !result ? [] : report === 'class-stats' ? [
    ['Students', result.totalStudents, 'bi-people'],
    ['Attendance', formatPercent(result.attendancePercentage), 'bi-calendar-check'],
    ['Average marks in exams', formatPercent(result.avgScore), 'bi-award'],
    ['Passed', formatPercent(result.passPercentage), 'bi-check2-circle'],
    ['Average in quizzes', formatPercent(result.quizAvgScore), 'bi-question-circle'],
    ['Present', result.presentCount, 'bi-check-circle'],
    ['Absent', result.absentCount, 'bi-x-circle'],
    ['Late', result.lateCount, 'bi-clock'],
    ['Assignments', result.assignmentsCount, 'bi-journal-text'],
    ['Quizzes', result.quizCount, 'bi-question-circle'],
    ['Exams', result.examCount, 'bi-clipboard-check'],
  ] : report === 'teacher-stats' ? [
    ['Classes', result.classesCount, 'bi-building'],
    ['Students', result.studentsCount, 'bi-people'],
    ['Assignments', result.assignmentsCreated, 'bi-journal-text'],
    ['Quizzes', result.quizzesCreated, 'bi-question-circle'],
    ['Exams', result.examsCreated, 'bi-clipboard-check'],
    ['Papers marked', result.gradedCount, 'bi-check2-square'],
  ] : [
    ['Billed', money(result.billed), 'bi-receipt'],
    ['Discount', money(result.discount), 'bi-tag'],
    ['Waived', money(result.waived), 'bi-slash-circle'],
    ['Paid', money(result.paid), 'bi-check-circle'],
    ...(result.lateFines ? [['Late fine received', money(result.lateFines), 'bi-clock-history'] as [string, React.ReactNode, string]] : []),
    ['Still open', money(result.outstanding), 'bi-hourglass'],
    ['Open fees', result.pendingCount, 'bi-list-check'],
  ];

  return (
    <Page title={t('nav.admin_reports')} error={error} onCloseError={() => setError('')} loading={loading}>
      <Nav variant="tabs" className="mb-3" activeKey={report} onSelect={(k) => { setReport(k as Report); setResult(null); }}>
        {([['class-stats', 'Class'], ['teacher-stats', 'Teacher'], ['finance-summary', 'nav.fees']] as const).map(([key, label]) => (
          <Nav.Item key={key}><Nav.Link eventKey={key}>{t(label)}</Nav.Link></Nav.Item>
        ))}
      </Nav>
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body>
          <Form onSubmit={(e) => { e.preventDefault(); run(async () => setResult(await reportService.get(report, query))); }}>
            <Row className="g-3 align-items-end">
              {report === 'class-stats' && (
                <Col md={3}>
                  <Form.Group controlId="classId">
                    <Form.Label>{t('Class')}</Form.Label>
                    <Form.Select required value={params.classId || ''} onChange={(e) => set({ classId: e.target.value })}>
                      <option value="">{t('Choose a class')}</option>
                      {classChoices(data?.classes).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
              )}
              {report === 'teacher-stats' && (
                <Col md={3}>
                  <Form.Group controlId="teacherId">
                    <Form.Label>{t('Teacher')}</Form.Label>
                    <Form.Select required value={params.teacherId || ''} onChange={(e) => set({ teacherId: e.target.value })}>
                      <option value="">{t('Choose a teacher')}</option>
                      {data?.teachers.map((x) => <option key={x.id} value={x.id}>{fullName(x)}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
              )}
              <Col md={2}><Form.Group controlId="from"><Form.Label>{t('From')}</Form.Label><Form.Control type="date" value={params.from || ''} max={params.to} onChange={(e) => set({ from: e.target.value })} /></Form.Group></Col>
              <Col md={2}><Form.Group controlId="to"><Form.Label>{t('To')}</Form.Label><Form.Control type="date" value={params.to || ''} min={params.from} onChange={(e) => set({ to: e.target.value })} /></Form.Group></Col>
              <Col className="d-flex gap-2">
                <Button type="submit" disabled={busy}>{t('Show')}</Button>
                {result && (['xlsx', 'csv'] as const).map((format) => (
                  <Button key={format} variant="outline-primary" disabled={busy} onClick={() => run(() => reportService.download(report, query, format))}>
                    <i className="bi bi-download me-2"></i>{format === 'xlsx' ? 'Excel' : 'CSV'}
                  </Button>
                ))}
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>
      {result && (
        <Row className="g-3">
          {cards.map(([label, value, icon]) => <Col key={label} sm={6} lg={4}><StatCard label={t(label)} value={value ?? '-'} icon={icon} /></Col>)}
          {report === 'finance-summary' && result.countByType && Object.keys(result.countByType).length > 0 && (
            <Col md={12}>
              <Card className="border-0 shadow-sm">
                <Table className="mb-0">
                  <thead><tr><th>{t('Type')}</th><th className="text-end">{t('Number')}</th></tr></thead>
                  <tbody>{Object.entries(result.countByType).map(([type, count]) => <tr key={type}><td>{t(readable(type))}</td><td className="text-end">{String(count)}</td></tr>)}</tbody>
                </Table>
              </Card>
            </Col>
          )}
        </Row>
      )}
    </Page>
  );
};
