import React, { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Modal, Table } from 'react-bootstrap';
import { ListTable } from '../components/ListTable';
import { Certificate } from '../components/Certificate';
import { ChildPage } from '../components/ChildPage';
import { OwnLoginNote } from '../components/OwnLoginNote';
import { OwnPage } from '../components/OwnPage';
import { Empty, Loading } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText, resolveUrl } from '../services/api';
import { QuizAttempt, QuizListItem, QuizResult, QuizStats, studentQuizService } from '../services/studentQuizService';
import { Student } from '../types';
import { formatDate, formatDateTime, formatPercent, fullName } from '../utils/format';

type Answers = Record<string, number[]>;

const QuizRunner: React.FC<{
  quizId: string;
  studentId: string;
  attempt: QuizAttempt;
  onDone: (message: string) => void;
  onLeave: () => void;
}> = ({ quizId, studentId, attempt, onDone, onLeave }) => {
  const { t } = useLang();
  const { quiz } = attempt;
  const [answers, setAnswers] = useState<Answers>({});
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const sent = useRef(false);

  const submit = async () => {
    if (sent.current) return;
    sent.current = true;
    setSending(true);
    setError('');
    try {
      const result = await studentQuizService.submit(
        studentId, quizId, attempt.submissionId, Object.entries(answers).map(([questionId, selected]) => ({ questionId, selected }))
      );
      onDone(
        result.resultsPending
          ? t('Your answers have been handed in. Your teacher will share the result.')
          : t('Handed in. Your score: {score} of {total}.', { score: result.score ?? 0, total: result.totalPoints ?? 0 })
      );
    } catch (e: any) {
      setError(errorText(e));
      // Can be tried again only when the answers did not reach the server
      sent.current = !!e?.response;
      setSending(false);
    }
  };
  const latestSubmit = useRef(submit);
  latestSubmit.current = submit;

  useEffect(() => {
    if (!attempt.expiresAtEpochMs) return;
    const tick = () => {
      const seconds = Math.max(0, Math.round((attempt.expiresAtEpochMs! - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) latestSubmit.current();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [attempt.expiresAtEpochMs]);

  const choose = (questionId: string, option: number, several: boolean) =>
    setAnswers((all) => {
      const current = all[questionId] || [];
      const next = !several ? [option] : current.includes(option) ? current.filter((x) => x !== option) : [...current, option].sort();
      return { ...all, [questionId]: next };
    });

  const questions: any[] = quiz.questions || [];
  const answered = questions.filter((q) => answers[q.id]?.length).length;

  return (
    <Card className="border-0 shadow-sm">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center sticky-top">
        <div>
          <strong>{quiz.title}</strong>
          <div className="small text-muted">{[quiz.subject, `${t('Attempt')} ${attempt.attemptNo}`, `${answered} / ${questions.length}`].filter(Boolean).join(' • ')}</div>
        </div>
        {left !== null && (
          <div className="text-end">
            <div className="small text-muted">{t('Time left')}</div>
            <h5 className={`mb-0 ${left <= 60 ? 'text-danger' : ''}`}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</h5>
          </div>
        )}
      </Card.Header>
      <Card.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {questions.map((q, i) => {
          const several = q.type === 'MCQ';
          return (
            <fieldset key={q.id} className="mb-4">
              <legend className="fs-6 fw-bold">{i + 1}. {q.text}</legend>
              {several && <div className="small text-muted mb-1">{t('More than one answer can be right.')}</div>}
              {q.imageUrl && <img src={resolveUrl(q.imageUrl)} alt="" className="mb-2 rounded" style={{ maxWidth: '100%' }} />}
              {(q.options || []).map((option: string, n: number) => (
                <Form.Check
                  key={n}
                  id={`${q.id}-${n}`}
                  type={several ? 'checkbox' : 'radio'}
                  name={q.id}
                  label={option}
                  checked={(answers[q.id] || []).includes(n)}
                  onChange={() => choose(q.id, n, several)}
                />
              ))}
            </fieldset>
          );
        })}
        <div className="d-flex justify-content-end gap-2">
          <Button variant="outline-secondary" onClick={onLeave}>{t('Continue later')}</Button>
          <Button onClick={submit} disabled={sending || sent.current}>{t('Hand in')}</Button>
        </div>
        {attempt.expiresAtEpochMs && <p className="small text-muted text-end mt-2 mb-0">{t('The clock keeps running when you leave this page.')}</p>}
      </Card.Body>
    </Card>
  );
};

/** The quizzes of one student. Without `mayWork` only the results can be looked at. */
const Quizzes: React.FC<{ student: Student; mayWork: boolean }> = ({ student, mayWork }) => {
  const { t } = useLang();
  const { data: quizzes, loading, error, setError, reload } = useLoad(() => studentQuizService.list(student.id), [student.id]);
  const [running, setRunning] = useState<{ quizId: string; attempt: QuizAttempt } | null>(null);
  const [message, setMessage] = useState('');
  const [shown, setShown] = useState<{ quiz: QuizListItem; results: QuizResult[] | null; stats?: QuizStats } | null>(null);

  const start = async (q: QuizListItem) => {
    setMessage('');
    setError('');
    try {
      setRunning({ quizId: q.id, attempt: await studentQuizService.start(student.id, q.id) });
    } catch (e) {
      setError(errorText(e));
    }
  };

  const openResults = async (quiz: QuizListItem) => {
    setShown({ quiz, results: null });
    try {
      const [results, stats] = await Promise.all([
        studentQuizService.getResults(student.id, quiz.id),
        studentQuizService.getStats(student.id, quiz.id),
      ]);
      setShown({ quiz, results, stats });
    } catch (e) {
      setShown(null);
      setError(errorText(e));
    }
  };

  const best = shown?.results?.length ? shown.results.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const stats = shown?.stats;

  if (running) {
    return (
      <QuizRunner
        {...running}
        studentId={student.id}
        onLeave={() => setRunning(null)}
        onDone={(text) => {
          setRunning(null);
          setMessage(text);
          reload();
        }}
      />
    );
  }
  if (loading) return <Loading />;

  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {message && <Alert variant="success" dismissible onClose={() => setMessage('')}>{message}</Alert>}
      {!mayWork && <OwnLoginNote />}
      <Card className="border-0 shadow-sm">
        {!quizzes?.length ? (
          <Empty icon="bi-clipboard-check">{t('No quizzes or tests')}</Empty>
        ) : (
          <ListTable>
            <thead><tr><th>{t('Title')}</th><th>{t('Subject')}</th><th>{t('Type')}</th><th>{t('Due date')}</th><th>{t('Attempts')}</th><th></th></tr></thead>
            <tbody>
              {quizzes.map((q) => {
                const usedUp = !!q.maxAttempts && q.attempts >= q.maxAttempts;
                return (
                  <tr key={q.id}>
                    <td><strong>{q.title}</strong>{q.optional && <Badge bg="light" text="dark" className="ms-2">{t('Optional')}</Badge>}</td>
                    <td>{q.subject || '-'}</td>
                    <td>{t(q.type === 'EXAM' ? 'Test' : 'Quiz')}</td>
                    <td className={q.closed ? 'text-danger' : ''}>{formatDate(q.dueDate)}</td>
                    <td>{q.maxAttempts ? `${q.attempts} / ${q.maxAttempts}` : q.attempts}</td>
                    <td className="text-end text-nowrap">
                      {q.attempts > 0 && <Button size="sm" variant="outline-secondary" className="me-2" onClick={() => openResults(q)}>{t('Results')}</Button>}
                      {mayWork && (
                        <Button size="sm" disabled={usedUp || q.closed} onClick={() => start(q)}>
                          {t(q.closed ? 'Closed' : usedUp ? 'Done' : q.attempts > 0 ? 'Try again' : 'Start')}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </ListTable>
        )}
      </Card>

      <Modal show={!!shown} onHide={() => setShown(null)} size="lg">
        <Modal.Header closeButton><Modal.Title>{shown?.quiz.title}</Modal.Title></Modal.Header>
        <Modal.Body>
          {!shown?.results ? <Loading /> : stats?.resultsPending ? (
            <Empty icon="bi-hourglass-split">{t('Your teacher has not shared the results yet.')}</Empty>
          ) : (
            <>
              {stats && best && (
                <p>
                  <strong>{t('Best result')}: {stats.myBest} / {stats.totalPoints} ({formatPercent(stats.myPercentage)})</strong>
                  <br />
                  <span className="text-muted">
                    {t('Rank {rank} of {count}', { rank: stats.rank, count: stats.participants })} • {t('Class average')} {formatPercent(stats.avgPercentage)}
                  </span>
                </p>
              )}
              <Table responsive>
                <thead><tr><th>{t('Attempt')}</th><th>{t('Score')}</th><th>{t('Result')}</th><th>{t('Handed in on')}</th></tr></thead>
                <tbody>
                  {shown.results.map((r) => (
                    <tr key={r.attemptNo}>
                      <td>{r.attemptNo}</td>
                      <td>{r.score} / {r.totalPoints}</td>
                      <td>{r.passed === undefined ? '-' : <StatusBadge status={r.passed ? 'PASSED' : 'FAILED'} />}</td>
                      <td>{formatDateTime(r.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShown(null)}>{t('Close')}</Button>
          {best && best.passed !== false && !stats?.resultsPending && (
            <Button variant="outline-primary" onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print certificate')}</Button>
          )}
        </Modal.Footer>
      </Modal>
      {shown && best && best.passed !== false && (
        <Certificate
          studentName={fullName(student)}
          className={student.className}
          title={shown.quiz.title}
          subject={shown.quiz.subject}
          date={formatDate(best.submittedAt)}
          result={`${best.score} / ${best.totalPoints}`}
        />
      )}
    </>
  );
};

export const StudentQuizzes: React.FC = () => <OwnPage title="nav.quizzes_tests">{(me) => <Quizzes student={me} mayWork />}</OwnPage>;

export const ParentQuizzes: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('nav.quizzes_tests')}>{(child) => <Quizzes student={child} mayWork={child.sharedLogin !== false} />}</ChildPage>;
};
