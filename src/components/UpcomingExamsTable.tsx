import React from 'react';
import { Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { formatDate, shortTime } from '../utils/format';
import { Empty } from './Page';

/** The exams that are still to come, the next one first. */
export const UpcomingExamsTable: React.FC<{ exams: any[] }> = ({ exams }) => {
  const { t } = useLang();
  if (exams.length === 0) return <Empty icon="bi-calendar-event">{t('No upcoming exams')}</Empty>;
  return (
    <Table responsive hover className="align-middle mb-0">
      <thead><tr><th>{t('Exam')}</th><th>{t('Subject')}</th><th>{t('Date')}</th><th>{t('Time')}</th><th>{t('Room')}</th><th>{t('Marks')}</th></tr></thead>
      <tbody>
        {[...exams].sort((a, b) => `${a.examDate}${a.startTime || ''}`.localeCompare(`${b.examDate}${b.startTime || ''}`)).map((e) => (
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
  );
};
