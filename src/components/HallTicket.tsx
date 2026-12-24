import React from 'react';
import { Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { Exam, Student } from '../types';
import { formatDate, fullName, shortTime } from '../utils/format';
import { Avatar } from './Avatar';
import { Paper } from './Paper';

export interface ExamGroup {
  key: string;
  name: string;
  papers: Exam[];
}

/** The papers of an exam that share its name, for the exams with a paper still to come. */
export function upcomingGroups(exams: Exam[], classId: string, today: string): ExamGroup[] {
  const groups: Record<string, ExamGroup> = {};
  exams
    .filter((e) => e.classId === classId && e.examDate)
    .sort((a, b) => `${a.examDate}${a.startTime || ''}`.localeCompare(`${b.examDate}${b.startTime || ''}`))
    .forEach((e) => {
      const key = `${e.name.trim().toLowerCase()}|${e.academicYear || ''}`;
      (groups[key] = groups[key] || { key, name: e.name.trim(), papers: [] }).papers.push(e);
    });
  return Object.values(groups).filter((g) => g.papers.some((e) => e.examDate >= today));
}

export const HallTicket: React.FC<{ student: Student; group: ExamGroup }> = ({ student, group }) => {
  const { t } = useLang();
  const { rules } = useSchool();
  const notes = Array.from(new Set(group.papers.map((e) => e.instructions?.trim()).filter(Boolean)));
  return (
    <Paper title={<>{t('Hall ticket')}<div className="small">{group.name}</div></>} signatures={[t('Student'), t('Invigilator')]}>
      <div className="d-flex justify-content-between mb-3">
        <div>
          <h5>{fullName(student)}</h5>
          <div>{t('Class')}: {student.className || '-'}</div>
          <div>{t('Admission number')}: {student.admissionNumber}</div>
          {student.rollNumber && <div>{t('Roll number')}: <strong>{student.rollNumber}</strong></div>}
        </div>
        <Avatar src={student.profilePicture} alt={fullName(student)} size={96} />
      </div>
      <Table bordered size="sm">
        <thead><tr><th>{t('Date')}</th><th>{t('Time')}</th><th>{t('Subject')}</th><th>{t('Room')}</th><th>{t('Marks')}</th><th>{t('Signature')}</th></tr></thead>
        <tbody>
          {group.papers.map((e) => (
            <tr key={e.id}>
              <td>{formatDate(e.examDate)}</td>
              <td>{[shortTime(e.startTime), shortTime(e.endTime)].filter(Boolean).join(' - ') || '-'}</td>
              <td>{e.subjectName || '-'}</td>
              <td>{e.venue || '-'}</td>
              <td>{e.totalMarks}</td>
              <td></td>
            </tr>
          ))}
        </tbody>
      </Table>
      {(rules?.hallTicketInstructions || notes.length > 0) && (
        <>
          <strong>{t('Instructions')}</strong>
          <div style={{ whiteSpace: 'pre-wrap' }}>{[rules?.hallTicketInstructions, ...notes].filter(Boolean).join('\n')}</div>
        </>
      )}
    </Paper>
  );
};
