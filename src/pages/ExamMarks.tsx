import React, { useEffect, useState } from 'react';
import { Badge, Button, Card, Form, Table } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Empty, Page } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { examService } from '../services/examService';
import { formatDate, formatPercent } from '../utils/format';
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
    return { exam, rows, locked: !mayChange(exam.classId) };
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
    if (!(await save())) return;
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
          <Card className="border-0 shadow-sm">
            {rows.length === 0 ? <Empty icon="bi-people">{t('There are no students in this class')}</Empty> : (
              <>
                <Table responsive hover className="mb-0 align-middle">
                  <thead><tr><th>{t('Roll number')}</th><th>{t('Name')}</th><th>{t('Marks')}</th><th>{t('Absent')}</th><th>%</th><th>{t('Grade')}</th><th>{t('Result')}</th><th>{t('Remarks')}</th></tr></thead>
                  <tbody>
                    {rows.map((r) => {
                      const x = entries[r.studentId] || { marks: '', absent: false, remarks: '' };
                      return (
                        <tr key={r.studentId}>
                          <td>{r.rollNumber || '-'}</td>
                          <td>{r.studentName}</td>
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
                </Table>
                {!data?.locked && <Card.Footer className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <span className="text-muted">{open > 0 && t('{count} students without marks', { count: open })}</span>
                  <div className="d-flex gap-2">
                    <Button type="submit" disabled={saving || filled.length === 0}>{saving ? t('Saving...') : t('Save marks')}</Button>
                    {!exam.isPublished && <Button variant="success" disabled={saving || filled.length === 0} onClick={() => setPublishing(true)}>{t('Publish results')}</Button>}
                  </div>
                </Card.Footer>}
              </>
            )}
          </Card>
        </Form>
      )}
      <ConfirmDialog show={publishing} variant="success" title={t('Publish the results?')} confirm={t('Publish')} onHide={() => setPublishing(false)} onConfirm={publish}>
        {t('Students and parents see the marks and are notified.')} {open > 0 && t('{count} students without marks', { count: open })}
      </ConfirmDialog>
    </Page>
  );
};
