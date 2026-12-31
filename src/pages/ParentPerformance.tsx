import React from 'react';
import { Alert, Card, Col, ProgressBar, Row, Tab, Tabs } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { Attachments } from '../components/Attachments';
import { ChildPage } from '../components/ChildPage';
import { ExamResultsTable } from '../components/ExamResultsTable';
import { Empty, Loading, StatCard } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { UpcomingExamsTable } from '../components/UpcomingExamsTable';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { examService } from '../services/examService';
import { parentService } from '../services/parentService';
import { studentService } from '../services/studentService';
import { formatDate, formatPercent } from '../utils/format';

const Performance: React.FC<{ childId: string }> = ({ childId }) => {
  const { t } = useLang();
  const [params] = useSearchParams();
  const { data, loading, error } = useLoad(async () => {
    const [grades, work, results, upcoming] = await Promise.all([
      parentService.getChildPerformance(childId),
      parentService.getChildAssignments(childId),
      examService.resultsOfStudent(childId),
      studentService.getUpcomingExams(childId, 180),
    ]);
    return { grades, work, results, upcoming };
  }, [childId]);

  if (loading) return <Loading />;
  if (error || !data) return <Alert variant="danger">{error}</Alert>;
  const { grades, work, results, upcoming } = data;

  return (
    <>
      <Row className="g-3 mb-4">
        <Col xs={6} md={4}><StatCard label={t('Average in exams this year')} value={formatPercent(grades.examAverage)} icon="bi-star" color="warning" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Marked work')} value={`${grades.gradedAssignments} / ${grades.totalAssignments}`} icon="bi-check2-square" color="success" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Exam results')} value={results.length} icon="bi-clipboard-data" color="info" /></Col>
      </Row>
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Tabs defaultActiveKey={params.get('tab') || 'exams'} className="mb-3">
            <Tab eventKey="upcoming" title={t('Upcoming exams')}><UpcomingExamsTable exams={upcoming} /></Tab>
            <Tab eventKey="exams" title={t('Exam results')}><ExamResultsTable results={results} /></Tab>
            <Tab eventKey="work" title={t('Homework and quizzes')}>
              {work.length === 0 ? <Empty>{t('Nothing here')}</Empty> : (
                <ListTable>
                  <thead><tr><th>{t('Title')}</th><th>{t('Subject')}</th><th>{t('Due date')}</th><th>{t('Marks')}</th><th>{t('Status')}</th></tr></thead>
                  <tbody>
                    {work.map(({ assignment: a, submission: s }) => (
                      <tr key={a.id}>
                        <td>
                          <strong>{a.title}</strong>
                          <Attachments files={a.attachments} load={(name) => studentService.getAssignmentAttachmentBlob(a.id, name)} />
                          {s?.feedback && <div className="small text-muted">{t('Feedback')}: {s.feedback}</div>}
                        </td>
                        <td>{a.subject || '-'}</td>
                        <td>{formatDate(a.dueDate)}</td>
                        <td>{s?.marksObtained ?? '-'}{a.maxMarks ? ` / ${a.maxMarks}` : ''}</td>
                        <td><StatusBadge status={s?.status || 'PENDING'} /></td>
                      </tr>
                    ))}
                  </tbody>
                </ListTable>
              )}
            </Tab>
            <Tab eventKey="subjects" title={t('By subject')}>
              {grades.subjectGrades.length === 0 ? <Empty>{t('Nothing has been marked yet')}</Empty> : grades.subjectGrades.map((g) => (
                <div key={g.subject} className="mb-3">
                  <div className="d-flex justify-content-between">
                    <span>{g.subject}</span>
                    <span>{g.totalMarks} / {g.maxMarks} ({formatPercent(g.percentage)})</span>
                  </div>
                  <ProgressBar now={g.percentage || 0} />
                </div>
              ))}
            </Tab>
          </Tabs>
        </Card.Body>
      </Card>
    </>
  );
};

export const ParentPerformance: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('nav.performance')}>{(child) => <Performance childId={child.id} />}</ChildPage>;
};
