import React from 'react';
import { Button, Card, ListGroup } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { isOn } from '../utils/features';
import { daysUntil, formatDate, readable, shortTime } from '../utils/format';
import { ListTable } from './ListTable';
import { Empty } from './Page';
import { StatusBadge } from './StatusBadge';
import { schoolClock } from './TimetableGrid';

/** The lessons of a student today. The name is for a parent with several children. */
export const LessonsToday: React.FC<{ periods: any[]; attendance?: string; name?: string }> = ({ periods, attendance, name }) => {
  const { rules, today } = useSchool();
  const { t } = useLang();
  const holiday = rules?.holidays?.includes(today);
  const { day, time } = schoolClock(rules?.timezone);
  const lessons = holiday ? [] : periods.filter((p) => p.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
  return (
    <Card className="border-0 shadow-sm h-100">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <h5 className="mb-0">{t("Today's classes")}{name && `: ${name}`}</h5>
        {attendance && <StatusBadge status={attendance} />}
      </Card.Header>
      {lessons.length === 0 ? (
        <Empty icon="bi-calendar3">{t(holiday ? 'Today is a holiday. There are no classes.' : 'No classes today')}</Empty>
      ) : (
        <ListGroup variant="flush">
          {lessons.map((p, i) => (
            <ListGroup.Item key={i} active={false} className={shortTime(p.startTime) <= time && time < shortTime(p.endTime) ? 'bg-success bg-opacity-10' : ''}>
              <strong>{p.subjectName || t(readable(p.periodType))}</strong>
              <div className="small text-muted">
                {[`${shortTime(p.startTime)} - ${shortTime(p.endTime)}`, p.teacherName, p.room && `${t('Room')} ${p.room}`].filter(Boolean).join(' • ')}
              </div>
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}
    </Card>
  );
};

interface WorkToHandInProps {
  pending: { id: string; type?: string; title: string; subject?: string; dueDate?: string }[];
  /** Where the pages are: /student or /parent. */
  base: string;
  /** Of the child, on the pages of a parent. */
  studentId?: string;
  name?: string;
  /** The student has a login of their own: the parent only looks. */
  mayWork?: boolean;
}

export const WorkToHandIn: React.FC<WorkToHandInProps> = ({ pending, base, studentId, name, mayWork = true }) => {
  const { rules } = useSchool();
  const { t } = useLang();
  const navigate = useNavigate();
  const isQuiz = (type?: string) => type === 'QUIZ' || type === 'EXAM';
  const shown = pending.filter((a) => isOn(rules, 'onlineLearning') || !isQuiz(a.type));
  const child = studentId ? `?child=${studentId}` : '';
  return (
    <Card className="border-0 shadow-sm h-100">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <h5 className="mb-0">{t('Work to hand in')}{name && `: ${name}`}</h5>
        <Link to={`${base}/assignments${child}`} className="small">{t('View all')}</Link>
      </Card.Header>
      {shown.length === 0 ? (
        <Empty icon="bi-check2-circle">{t('Nothing to hand in')}</Empty>
      ) : (
        <ListTable>
          <thead><tr><th>{t('Title')}</th><th>{t('Subject')}</th><th>{t('Due date')}</th><th></th></tr></thead>
          <tbody>
            {shown.map((a) => {
              const left = daysUntil(a.dueDate, rules?.timezone);
              const quiz = isQuiz(a.type);
              return (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>{a.subject || '-'}</td>
                  <td className={left !== null && left <= 1 ? 'text-danger fw-bold' : ''}>{formatDate(a.dueDate)}</td>
                  <td className="text-end">
                    <Button size="sm" onClick={() => navigate(quiz ? `${base}/quizzes${child}` : `${base}/assignments?${studentId ? `child=${studentId}&` : ''}open=${a.id}`)}>
                      {t(!mayWork ? 'View' : quiz ? 'Start' : 'Hand in')}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </ListTable>
      )}
    </Card>
  );
};
