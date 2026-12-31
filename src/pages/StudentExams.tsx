import React from 'react';
import { Card, Col, Row, Tab, Tabs } from 'react-bootstrap';
import { Page, StatCard } from '../components/Page';
import { ExamResultsTable } from '../components/ExamResultsTable';
import { UpcomingExamsTable } from '../components/UpcomingExamsTable';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { examService } from '../services/examService';
import { studentService } from '../services/studentService';
import { daysUntil, formatPercent } from '../utils/format';

export const StudentExams: React.FC = () => {
  const { user } = useAuth();
  const { rules } = useSchool();
  const { t } = useLang();
  const { data, loading, error } = useLoad(async () => {
    const me = await studentService.getMe();
    const [upcoming, results] = await Promise.all([studentService.getUpcomingExams(me.id, 180), examService.resultsOfStudent(me.id)]);
    return { upcoming: upcoming.sort((a, b) => a.examDate.localeCompare(b.examDate)), results };
  }, [user?.id]);

  const marked = (data?.results || []).filter((r) => r.percentage != null);
  const average = marked.length ? marked.reduce((sum, r) => sum + (r.percentage || 0), 0) / marked.length : null;
  const best = marked.length ? marked.reduce((a, b) => ((b.percentage || 0) > (a.percentage || 0) ? b : a)) : null;
  const next = data?.upcoming[0];
  const left = daysUntil(next?.examDate, rules?.timezone);

  return (
    <Page title={t('nav.exams_results')} error={error} loading={loading}>
      <Row className="g-3 mb-4">
        <Col xs={6} md={4}><StatCard label={t('Average of {count} results', { count: marked.length })} value={formatPercent(average)} icon="bi-star" /></Col>
        <Col xs={6} md={4}>
          <StatCard label={t('Next exam')} value={left === null ? '-' : left === 0 ? t('Today') : t('in {days} days', { days: left })} icon="bi-calendar-event" color="info" />
        </Col>
        <Col xs={6} md={4}><StatCard label={best ? `${t('Best result')}: ${best.subjectName || best.examName}` : t('Best result')} value={formatPercent(best?.percentage)} icon="bi-trophy" color="success" /></Col>
      </Row>
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Tabs defaultActiveKey="upcoming" className="mb-3">
            <Tab eventKey="upcoming" title={t('Upcoming exams')}>
              <UpcomingExamsTable exams={data?.upcoming || []} />
            </Tab>
            <Tab eventKey="results" title={t('Results')}>
              <ExamResultsTable results={data?.results || []} />
            </Tab>
          </Tabs>
        </Card.Body>
      </Card>
    </Page>
  );
};
