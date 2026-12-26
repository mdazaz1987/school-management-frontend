import React from 'react';
import { Button, Form, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { Option } from './Fields';

export interface Paper {
  key: number;
  subjectId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  totalMarks?: number;
}

let nextKey = 1;
/** A new paper; times and marks are usually the same as in the one before. */
export const newPaper = (before?: Paper, subjectId = ''): Paper => ({
  key: nextKey++, subjectId, examDate: '', startTime: before?.startTime || '', endTime: before?.endTime || '', totalMarks: before?.totalMarks,
});

/** The papers of an exam: one line for each subject. */
export const ExamPapers: React.FC<{ papers: Paper[]; subjects: { value: string; label: string }[]; disabled?: boolean; onChange: (papers: Paper[]) => void }> = ({ papers, subjects, disabled, onChange }) => {
  const { t } = useLang();
  const set = (key: number, part: Partial<Paper>) => onChange(papers.map((p) => (p.key === key ? { ...p, ...part } : p)));
  const missing = subjects.filter((s) => !papers.some((p) => p.subjectId === s.value));
  const last = papers[papers.length - 1];
  const addAll = () => {
    const kept = papers.filter((p) => p.subjectId || p.examDate);
    onChange([...kept, ...missing.map((s) => newPaper(last, s.value))]);
  };
  const optionsFor = (paper: Paper): Option[] => [...missing, ...subjects.filter((s) => s.value === paper.subjectId)];
  return (
    <>
      <Table responsive borderless className="align-middle mb-2">
        <thead>
          <tr>{['Subject', 'Date', 'Starts at', 'Ends at', 'Total marks', ''].map((h) => <th key={h} className="fw-normal text-nowrap">{h && t(h)}</th>)}</tr>
        </thead>
        <tbody>
          {papers.map((p) => (
            <tr key={p.key}>
              <td style={{ minWidth: 170 }}>
                <Form.Select required disabled={disabled} aria-label={t('Subject')} value={p.subjectId} onChange={(e) => set(p.key, { subjectId: e.target.value })}>
                  <option value="">{t('Choose a subject')}</option>
                  {optionsFor(p).map((s) => typeof s !== 'string' && <option key={s.value} value={s.value}>{s.label}</option>)}
                </Form.Select>
              </td>
              <td><Form.Control required type="date" aria-label={t('Date')} value={p.examDate} onChange={(e) => set(p.key, { examDate: e.target.value })} /></td>
              <td><Form.Control type="time" aria-label={t('Starts at')} value={p.startTime} onChange={(e) => set(p.key, { startTime: e.target.value })} /></td>
              <td><Form.Control type="time" aria-label={t('Ends at')} value={p.endTime} onChange={(e) => set(p.key, { endTime: e.target.value })} /></td>
              <td style={{ minWidth: 100 }}><Form.Control required type="number" min={1} aria-label={t('Total marks')} value={p.totalMarks ?? ''} onChange={(e) => set(p.key, { totalMarks: e.target.value === '' ? undefined : Number(e.target.value) })} /></td>
              <td className="text-end">
                {papers.length > 1 && <Button variant="outline-danger" title={t('Remove')} aria-label={t('Remove')} onClick={() => onChange(papers.filter((x) => x.key !== p.key))}><i className="bi bi-trash"></i></Button>}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="d-flex flex-wrap gap-2 mb-3">
        <Button size="sm" variant="outline-primary" disabled={disabled || missing.length === 0} onClick={() => onChange([...papers, newPaper(last)])}><i className="bi bi-plus-lg me-1"></i>{t('Add a paper')}</Button>
        <Button size="sm" variant="outline-secondary" disabled={disabled || missing.length === 0} onClick={addAll}>{t('Add all subjects of the class')}</Button>
      </div>
    </>
  );
};
