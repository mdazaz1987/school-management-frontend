import React, { useState } from 'react';
import { Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { Pager } from '../components/Pager';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { examService } from '../services/examService';
import { Exam } from '../types';
import { classChoices, classLabel, formatDate, shortTime } from '../utils/format';
import { loadExamClasses, mayChangeExams } from './ExamForm';

const PAGE_SIZE = 25;

export const ExamList: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState('');
  const [page, setPage] = useState(0);
  const [deleting, setDeleting] = useState<Exam | null>(null);
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const wholeSchool = office || hasRole('PRINCIPAL');
  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [exams, classes, mayChange] = await Promise.all([examService.list(), loadExamClasses(wholeSchool), mayChangeExams(office)]);
    return { exams: exams.sort((a, b) => (b.examDate || '').localeCompare(a.examDate || '')), classes, mayChange };
  }, [user?.schoolId, office, wholeSchool]);
  const q = search.trim().toLowerCase();
  const exams = (data?.exams || [])
    .filter((x) => !classId || x.classId === classId)
    .filter((x) => !q || `${x.name} ${x.subjectName || ''} ${x.term || ''}`.toLowerCase().includes(q));

  const remove = async () => {
    if (!deleting) return;
    setDeleting(null);
    try {
      await examService.remove(deleting.id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('Exams & Marks')}
      actions={<Button onClick={() => navigate('/exams/new')}><i className="bi bi-plus-lg me-2"></i>{t('Add an exam')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Row className="g-2 mb-3">
        <Col md={8}><Form.Control type="search" aria-label={t('Search')} placeholder={t('Exam, subject or term')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} /></Col>
        <Col md={4}>
          <Form.Select aria-label={t('Class')} value={classId} onChange={(e) => { setClassId(e.target.value); setPage(0); }}>
            <option value="">{t('All classes')}</option>
            {classChoices(data?.classes).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Form.Select>
        </Col>
      </Row>
      <Card className="border-0 shadow-sm">
        {exams.length === 0 ? <Empty icon="bi-clipboard-check">{t('No exams yet')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Exam')}</th><th>{t('Class')}</th><th>{t('Subject')}</th><th>{t('Date')}</th><th data-minor>{t('Total marks')}</th><th>{t('Result')}</th><th></th></tr></thead>
            <tbody>
              {exams.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((x) => (
                <tr key={x.id}>
                  <td><strong>{x.name}</strong><div className="small text-muted">{[x.term, x.academicYear].filter(Boolean).join(' • ')}</div></td>
                  <td>{classLabel(data?.classes.find((c) => c.id === x.classId)) || x.className || '-'}</td>
                  <td>{x.subjectName || '-'}</td>
                  <td>{formatDate(x.examDate)}<div className="small text-muted">{x.startTime && `${shortTime(x.startTime)} - ${shortTime(x.endTime)}`}</div></td>
                  <td>{x.totalMarks}</td>
                  <td><Badge bg={x.isPublished ? 'success' : 'secondary'}>{t(x.isPublished ? 'Published' : 'Not published')}</Badge></td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" className="me-2" onClick={() => navigate(`/exams/${x.id}/marks`)}>{t('Marks')}</Button>
                    {data?.mayChange(x.classId) && <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => navigate(`/exams/${x.id}/edit`)}><i className="bi bi-pencil"></i></Button>}
                    {office && <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(x)}><i className="bi bi-trash"></i></Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
        <Pager page={page} pages={Math.ceil(exams.length / PAGE_SIZE)} onChange={setPage} />
      </Card>
      <ConfirmDialog show={!!deleting} title={t('Delete "{name}"?', { name: deleting?.name || '' })} confirm={t('Delete')} onHide={() => setDeleting(null)} onConfirm={remove}>
        {t('The marks entered for it are deleted too. This cannot be undone.')}
      </ConfirmDialog>
    </Page>
  );
};
