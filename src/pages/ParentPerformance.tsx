import React from 'react';
import { Alert, Card, Col, ProgressBar, Row, Tab, Table, Tabs } from 'react-bootstrap';
import { Attachments } from '../components/Attachments';
import { ChildPage } from '../components/ChildPage';
import { ExamResultsTable } from '../components/ExamResultsTable';
import { Empty, Loading, StatCard } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { examService } from '../services/examService';
import { parentService } from '../services/parentService';
import { studentService } from '../services/studentService';
import { formatDate, formatPercent } from '../utils/format';

const Performance: React.FC<{ childId: string }> = ({ childId }) => {
  const { t } = useLang();
  const { data, loading, error } = useLoad(async () => {
    const [grades, work, results] = await Promise.all([
      parentService.getChildPerformance(childId),
      parentService.getChildAssignments(childId),
      examService.resultsOfStudent(childId),
    ]);
    return { grades, work, results };
  }, [childId]);

  if (loading) return <Loading />;
  if (error || !data) return <Alert variant="danger">{error}</Alert>;
  const { grades, work, results } = data;

  return (
    <>
      <Row className="g-3 mb-4">
        <Col md={4}><StatCard label={t('Average marks')} value={formatPercent(grades.averageMarks)} icon="bi-star" color="warning" /></Col>
        <Col md={4}><StatCard label={t('Marked work')} value={`${grades.gradedAssignments} / ${grades.totalAssignments}`} icon="bi-check2-square" color="success" /></Col>
        <Col md={4}><StatCard label={t('Exam results')} value={results.length} icon="bi-clipboard-data" color="info" /></Col>
      </Row>
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Tabs defaultActiveKey="exams" className="mb-3">
            <Tab eventKey="exams" title={t('Exam results')}><ExamResultsTable results={results} /></Tab>
            <Tab eventKey="work" title={t('Homework and quizzes')}>
              {work.length === 0 ? <Empty>{t('Nothing here')}</Empty> : (
                <Table responsive hover className="align-middle">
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
                </Table>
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
