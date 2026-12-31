import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Table } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Empty, Page } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { examService } from '../services/examService';
import { formatDate, formatDateTime, formatPercent } from '../utils/format';
import { mayChangeExams } from './ExamForm';

type Entry = { marks: string; absent: boolean; remarks: string };

export const ExamMarks: React.FC = () => {
  const { id = '' } = useParams();
  const { t } = useLang();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [publishing, setPublishing] = useState(false);
  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [exam, rows, mayChange] = await Promise.all([examService.getById(id), examService.marksheet(id), mayChangeExams(office)]);
    // An older server does not say who may enter marks
    const locked = !(exam.mayMark ?? mayChange(exam.classId));
    return { exam, rows, locked, mayPublish: exam.mayPublish ?? !locked };
  }, [id, office]);

  useEffect(() => {
    setEntries(Object.fromEntries((data?.rows || []).map((r) => [
      r.studentId, { marks: r.absent || r.marksObtained == null ? '' : String(r.marksObtained), absent: !!r.absent, remarks: r.remarks || '' },
    ])));
  }, [data]);

  const exam = data?.exam;
  const rows = data?.rows || [];
  const set = (studentId: string, part: Partial<Entry>) => setEntries((all) => ({ ...all, [studentId]: { ...all[studentId], ...part } }));
  // Students without a mark are left out: they stay open, they do not get 0
  const filled = rows.filter((r) => entries[r.studentId]?.absent || entries[r.studentId]?.marks !== '');
  const changes = rows.flatMap((r) => (r.changes || []).map((c) => ({ ...c, studentId: r.studentId, studentName: r.studentName })))
    .sort((a, b) => b.at.localeCompare(a.at));
  const markText = (marks: number | null | undefined, absent: boolean) => (absent ? t('Absent') : marks ?? '-');
  const open = rows.length - filled.length;

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await examService.saveMarks(id, filled.map((r) => {
        const x = entries[r.studentId];
        return { studentId: r.studentId, absent: x.absent, marksObtained: x.absent ? undefined : Number(x.marks), remarks: x.remarks || undefined };
      }));
      setMessage(t('Marks saved.'));
      await reload();
      return true;
    } catch (err) {
      setError(errorText(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    setPublishing(false);
    if (!data?.locked && !(await save())) return;
    try {
      await examService.publishResults(id);
      setMessage(t('Results published. Students and parents can see them now.'));
      reload();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <Page
      title={exam ? exam.name : t('Marks')}
      subtitle={exam && <>{[exam.subjectName, formatDate(exam.examDate), t('{count} marks', { count: exam.totalMarks })].filter(Boolean).join(' • ')} {exam.isPublished && <Badge bg="success">{t('Published')}</Badge>}</>}
      actions={<Button variant="outline-secondary" onClick={() => navigate('/exams')}>{t('Back')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading && !data}
    >
      {exam && (
        <Form onSubmit={save}>
          {data?.locked && <Alert variant="info">{t('Only the teacher of this subject or the office can enter these marks.')}</Alert>}
          {!data?.locked && exam.isPublished && <Alert variant="warning">{t('The results are published. Students and parents see a correction at once, and it is recorded below.')}</Alert>}
          <Card className="border-0 shadow-sm">
            {rows.length === 0 ? <Empty icon="bi-people">{t('There are no students in this class')}</Empty> : (
              <>
                <ListTable>
                  <thead><tr><th data-minor>{t('Roll number')}</th><th data-title>{t('Name')}</th><th>{t('Marks')}</th><th>{t('Absent')}</th><th data-minor>%</th><th data-minor>{t('Grade')}</th><th data-minor>{t('Result')}</th><th data-wide>{t('Remarks')}</th></tr></thead>
                  <tbody>
                    {rows.map((r) => {
                      const x = entries[r.studentId] || { marks: '', absent: false, remarks: '' };
                      return (
                        <tr key={r.studentId}>
                          <td>{r.rollNumber || '-'}</td>
                          <td>{r.rollNumber && <span className="d-md-none text-muted">{r.rollNumber}. </span>}{r.studentName}</td>
                          <td style={{ width: 130 }}>
                            <Form.Control type="number" size="sm" min={0} max={exam.totalMarks} step="any" aria-label={`${t('Marks')} ${r.studentName}`} disabled={data?.locked || x.absent} value={x.marks} onChange={(e) => set(r.studentId, { marks: e.target.value })} />
                          </td>
                          <td><Form.Check aria-label={`${t('Absent')} ${r.studentName}`} disabled={data?.locked} checked={x.absent} onChange={(e) => set(r.studentId, { absent: e.target.checked, marks: '' })} /></td>
                          <td>{formatPercent(r.percentage)}</td>
                          <td>{r.grade || '-'}</td>
                          <td><StatusBadge status={r.status} /></td>
                          <td><Form.Control size="sm" aria-label={`${t('Remarks')} ${r.studentName}`} disabled={data?.locked} value={x.remarks} onChange={(e) => set(r.studentId, { remarks: e.target.value })} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </ListTable>
                {(!data?.locked || (data.mayPublish && !exam.isPublished)) && <Card.Footer className="save-bar bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <span className="text-muted">{open > 0 && t('{count} students without marks', { count: open })}</span>
                  <div className="d-flex gap-2">
                    {!data?.locked && <Button type="submit" disabled={saving || filled.length === 0}>{saving ? t('Saving...') : t('Save marks')}</Button>}
                    {data?.mayPublish && !exam.isPublished && <Button variant="success" disabled={saving || filled.length === 0} onClick={() => setPublishing(true)}>{t('Publish results')}</Button>}
                  </div>
                </Card.Footer>}
              </>
            )}
          </Card>
          {changes.length > 0 && (
            <Card className="border-0 shadow-sm mt-4">
              <Card.Header className="bg-white"><strong>{t('Corrected marks')}</strong></Card.Header>
              <Table responsive className="mb-0 align-middle">
                <thead><tr><th data-title>{t('Name')}</th><th>{t('Before')}</th><th>{t('After')}</th><th>{t('Changed by')}</th><th>{t('Date')}</th><th></th></tr></thead>
                <tbody>
                  {changes.map((c, i) => (
                    <tr key={i}>
                      <td>{c.studentName}</td>
                      <td>{markText(c.from, c.fromAbsent)}</td>
                      <td>{markText(c.to, c.toAbsent)}</td>
                      <td>{c.byName || '-'}</td>
                      <td>{formatDateTime(c.at)}</td>
                      <td>{c.published && <Badge bg="warning" text="dark">{t('After publishing')}</Badge>}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          )}
        </Form>
      )}
      <ConfirmDialog show={publishing} variant="success" title={t('Publish the results?')} confirm={t('Publish')} onHide={() => setPublishing(false)} onConfirm={publish}>
        {t('Students and parents see the marks and are notified.')} {open > 0 && t('{count} students without marks', { count: open })}
      </ConfirmDialog>
    </Page>
  );
};
