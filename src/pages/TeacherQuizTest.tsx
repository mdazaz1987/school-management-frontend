import React from 'react';
import { Button, Card, Col, Form, Row } from 'react-bootstrap';
import { Question, QuizConfig, WorkForm, WorkPage } from '../components/WorkPage';
import { useLang } from '../contexts/LangContext';

const TYPES = ['QUIZ', 'EXAM'];
const newQuestion = (): Question => ({ type: 'SCQ', text: '', options: ['', ''], correctAnswers: [], points: 1 });

const QuizEditor: React.FC<{ form: WorkForm; change: (part: Partial<WorkForm>) => void }> = ({ form, change }) => {
  const { t } = useLang();
  const { quizConfig: config, questions } = form;
  const setConfig = (part: Partial<QuizConfig>) => change({ quizConfig: { ...config, ...part } });
  const set = (i: number, part: Partial<Question>) => change({ questions: questions.map((q, n) => (n === i ? { ...q, ...part } : q)) });
  const number = (label: string, key: 'timeLimitMinutes' | 'maxAttempts' | 'passingMarks', hint: string) => (
    <Col md={4}>
      <Form.Group className="mb-3" controlId={key}>
        <Form.Label>{t(label)}</Form.Label>
        <Form.Control type="number" min={1} value={config[key] ?? ''} placeholder={t(hint)} onChange={(e) => setConfig({ [key]: e.target.value ? Number(e.target.value) : null })} />
      </Form.Group>
    </Col>
  );

  return (
    <>
      <Row>
        {number('Time limit in minutes', 'timeLimitMinutes', 'No limit')}
        {number('Attempts allowed', 'maxAttempts', 'No limit')}
        {number('Marks needed to pass', 'passingMarks', 'No pass or fail')}
      </Row>
      <Form.Check id="showResults" className="mb-1" label={t('Students see their result right after handing in')} checked={config.showResultsImmediately !== false} onChange={(e) => setConfig({ showResultsImmediately: e.target.checked })} />
      <Form.Check id="optional" className="mb-3" label={t('Optional')} checked={!!config.optional} onChange={(e) => setConfig({ optional: e.target.checked })} />

      <h5>{t('Questions')} ({t('{count} marks', { count: questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0) })})</h5>
      {questions.map((q, i) => {
        const several = q.type === 'MCQ';
        return (
          <Card key={i} className="mb-3">
            <Card.Body>
              <div className="d-flex gap-2 mb-2">
                <strong className="pt-2">{i + 1}.</strong>
                <Form.Control as="textarea" rows={1} required aria-label={`${t('Question')} ${i + 1}`} placeholder={t('Question')} value={q.text || ''} onChange={(e) => set(i, { text: e.target.value })} />
                <Form.Control type="number" min={1} required style={{ width: 90 }} aria-label={`${t('Marks')} ${i + 1}`} value={q.points || ''} onChange={(e) => set(i, { points: Number(e.target.value) })} />
                <Button variant="outline-danger" aria-label={`${t('Remove')} ${i + 1}`} onClick={() => change({ questions: questions.filter((_, n) => n !== i) })}><i className="bi bi-trash"></i></Button>
              </div>
              <Form.Check id={`several-${i}`} type="switch" className="mb-2" label={t('More than one answer is right')} checked={several}
                onChange={(e) => set(i, { type: e.target.checked ? 'MCQ' : 'SCQ', correctAnswers: e.target.checked ? q.correctAnswers : (q.correctAnswers || []).slice(0, 1) })} />
              {(q.options || []).map((option, n) => (
                <div key={n} className="d-flex align-items-center gap-2 mb-2">
                  <Form.Check
                    type={several ? 'checkbox' : 'radio'}
                    name={`correct-${i}`}
                    title={t('Right answer')}
                    aria-label={`${t('Right answer')} ${i + 1}.${n + 1}`}
                    checked={(q.correctAnswers || []).includes(n)}
                    onChange={(e) => {
                      const now = q.correctAnswers || [];
                      set(i, { correctAnswers: !several ? [n] : e.target.checked ? [...now, n].sort() : now.filter((x) => x !== n) });
                    }}
                  />
                  <Form.Control required size="sm" aria-label={`${t('Answer')} ${i + 1}.${n + 1}`} placeholder={`${t('Answer')} ${n + 1}`} value={option} onChange={(e) => set(i, { options: q.options.map((x, k) => (k === n ? e.target.value : x)) })} />
                  {q.options.length > 2 && (
                    <Button size="sm" variant="link" className="text-danger" aria-label={`${t('Remove')} ${i + 1}.${n + 1}`}
                      onClick={() => set(i, {
                        options: q.options.filter((_, k) => k !== n),
                        correctAnswers: (q.correctAnswers || []).filter((x) => x !== n).map((x) => (x > n ? x - 1 : x)),
                      })}>
                      <i className="bi bi-x-lg"></i>
                    </Button>
                  )}
                </div>
              ))}
              <Button size="sm" variant="link" className="p-0" onClick={() => set(i, { options: [...(q.options || []), ''] })}>{t('Add an answer')}</Button>
            </Card.Body>
          </Card>
        );
      })}
      <Button variant="outline-primary" size="sm" className="mb-3" onClick={() => change({ questions: [...questions, newQuestion()] })}><i className="bi bi-plus-lg me-1"></i>{t('Add a question')}</Button>
    </>
  );
};

export const TeacherQuizTest: React.FC = () => {
  const { t } = useLang();
  return (
    <WorkPage
      title={t('nav.quiz_test')}
      addLabel={t('New quiz or test')}
      types={TYPES}
      emptyText={t('No quizzes or tests')}
      extra={(form, change) => <QuizEditor form={form} change={change} />}
    />
  );
};
