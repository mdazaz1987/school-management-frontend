import React from 'react';
import { Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { StudentResult } from '../services/examService';
import { formatDate, formatPercent } from '../utils/format';
import { Empty } from './Page';
import { StatusBadge } from './StatusBadge';

/** Published exam results of one student. */
export const ExamResultsTable: React.FC<{ results: StudentResult[] }> = ({ results }) => {
  const { t } = useLang();
  if (results.length === 0) return <Empty icon="bi-clipboard-data">{t('No results have been published yet')}</Empty>;
  return (
    <Table responsive hover className="align-middle mb-0">
      <thead>
        <tr>
          <th>{t('Exam')}</th><th>{t('Subject')}</th><th>{t('Date')}</th><th>{t('Marks')}</th><th>%</th><th>{t('Grade')}</th><th>{t('Result')}</th><th>{t('Remarks')}</th>
        </tr>
      </thead>
      <tbody>
        {results.map((r, i) => (
          <tr key={r.id || i}>
            <td><strong>{r.examName}</strong></td>
            <td>{r.subjectName || '-'}</td>
            <td>{formatDate(r.examDate)}</td>
            <td>{r.absent ? t('Absent') : `${r.marksObtained ?? '-'} / ${r.totalMarks}`}</td>
            <td>{formatPercent(r.percentage)}</td>
            <td>{r.grade || '-'}</td>
            <td><StatusBadge status={r.status} /></td>
            <td>{r.remarks || '-'}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
};
