import React from 'react';
import { Card, Col, Row, Tab, Table, Tabs } from 'react-bootstrap';
import { Empty, Page, StatCard } from '../components/Page';
import { ExamResultsTable } from '../components/ExamResultsTable';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { examService } from '../services/examService';
import { studentService } from '../services/studentService';
import { daysUntil, formatDate, formatPercent, shortTime } from '../utils/format';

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
        <Col md={4}><StatCard label={t('Average of {count} results', { count: marked.length })} value={formatPercent(average)} icon="bi-star" /></Col>
        <Col md={4}>
          <StatCard label={t('Next exam')} value={left === null ? '-' : left === 0 ? t('Today') : t('in {days} days', { days: left })} icon="bi-calendar-event" color="info" />
        </Col>
        <Col md={4}><StatCard label={best ? `${t('Best result')}: ${best.subjectName || best.examName}` : t('Best result')} value={formatPercent(best?.percentage)} icon="bi-trophy" color="success" /></Col>
      </Row>
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Tabs defaultActiveKey="upcoming" className="mb-3">
            <Tab eventKey="upcoming" title={t('Upcoming exams')}>
              {!data?.upcoming.length ? (
                <Empty icon="bi-calendar-event">{t('No upcoming exams')}</Empty>
              ) : (
                <Table responsive hover className="align-middle">
                  <thead><tr><th>{t('Exam')}</th><th>{t('Subject')}</th><th>{t('Date')}</th><th>{t('Time')}</th><th>{t('Room')}</th><th>{t('Marks')}</th></tr></thead>
                  <tbody>
                    {data.upcoming.map((e) => (
                      <tr key={e.id}>
                        <td>
                          <strong>{e.name}</strong>
                          {(e.description || e.instructions) && <div className="small text-muted">{[e.description, e.instructions].filter(Boolean).join(' • ')}</div>}
                        </td>
                        <td>{e.subjectName || '-'}</td>
                        <td>{formatDate(e.examDate)}</td>
                        <td>{[shortTime(e.startTime), shortTime(e.endTime)].filter(Boolean).join(' - ') || '-'}</td>
                        <td>{e.venue || '-'}</td>
                        <td>{e.totalMarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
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
