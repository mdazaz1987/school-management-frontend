import React, { useState } from 'react';
import { Button, Col, Form, Row, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { errorText } from '../services/api';
import { ReportCard, reportCardService } from '../services/reportCardService';
import { formatDate, formatPercent } from '../utils/format';
import { Avatar } from './Avatar';
import { Paper } from './Paper';

const Remark: React.FC<{ card: ReportCard; onChange: (card: ReportCard) => void }> = ({ card, onChange }) => {
  const { t } = useLang();
  const [text, setText] = useState(card.remark || '');
  const [error, setError] = useState('');
  const save = async () => {
    setError('');
    try {
      onChange(await reportCardService.saveRemark(card.studentId, card.academicYear, text));
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <div className="d-print-none d-flex flex-wrap gap-2">
      <Form.Control className="flex-grow-1" style={{ flexBasis: 140, width: 0, minWidth: 0 }} aria-label={t('Remark of the class teacher')} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
      <Button variant="outline-primary" disabled={text.trim() === (card.remark || '')} onClick={save}>{t('Save')}</Button>
      {error && <div className="w-100 small text-danger">{error}</div>}
    </div>
  );
};

/** The published results of a year on one page: subjects down, exams across. */
export const ReportCardSheet: React.FC<{ card: ReportCard; onChange?: (card: ReportCard) => void }> = ({ card, onChange }) => {
  const { t } = useLang();
  const { rules } = useSchool();
  const subjects = Array.from(new Set(card.exams.flatMap((e) => e.marks.map((m) => m.subject || '-'))));
  const facts: [string, string | undefined][] = [
    ['Name', card.studentName], ['Class', card.className], ['Admission number', card.admissionNumber], ['Roll number', card.rollNumber],
    ['Date of birth', formatDate(card.dateOfBirth, '')], ['Father', card.fatherName], ['Mother', card.motherName],
  ];
  return (
    <Paper title={<>{t('Report card')}<div className="small">{card.academicYear}</div></>} signatures={[card.classTeacher || t('Class teacher'), t('Parent')]}>
      <div className="d-flex gap-3 mb-3">
        <Row className="flex-grow-1">
          {facts.filter(([, v]) => v).map(([k, v]) => <Col xs={6} key={k}><span className="text-muted">{t(k)}:</span> <strong>{v}</strong></Col>)}
        </Row>
        {card.profilePicture && <Avatar src={card.profilePicture} size={80} />}
      </div>
      {card.exams.length === 0 ? <p className="text-center text-muted py-4">{t('No results have been published for this year')}</p> : (
        <Table bordered size="sm" responsive className="text-center align-middle">
          <thead>
            <tr><th className="text-start">{t('Subject')}</th>{card.exams.map((e, i) => <th key={i}>{e.name}{e.term && <div className="small fw-normal">{e.term}</div>}</th>)}</tr>
          </thead>
          <tbody>
            {subjects.map((s) => (
              <tr key={s}>
                <td className="text-start">{s}</td>
                {card.exams.map((e, i) => (
                  <td key={i}>
                    {e.marks.filter((m) => (m.subject || '-') === s).map((m, n) => (
                      <div key={n}>{m.absent ? t('Absent') : `${m.marks ?? '-'} / ${m.maximum ?? '-'}`} {m.grade && <strong className="ms-1">{m.grade}</strong>}</div>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th className="text-start">{t('Total')}</th>
              {card.exams.map((e, i) => <th key={i}>{e.total ?? '-'} / {e.maximum ?? '-'}<div className="small">{formatPercent(e.percentage)} {e.grade}</div></th>)}
            </tr>
          </tbody>
        </Table>
      )}
      <Table bordered size="sm">
        <tbody>
          <tr><td>{t('Whole year')}</td><td><strong>{card.percentage == null ? '-' : `${card.total} / ${card.maximum} (${formatPercent(card.percentage)})`}</strong></td></tr>
          <tr><td>{t('Grade')}</td><td><strong>{card.grade || '-'}</strong></td></tr>
          <tr><td>{t('Result')}</td><td><strong>{card.passed == null ? '-' : t(card.passed ? 'Passed in every exam' : 'Not passed in every exam')}</strong></td></tr>
          <tr><td>{t('nav.attendance')}</td><td><strong>{card.schoolDays ? t('{days} of {all} days ({percent})', { days: card.daysAttended, all: card.schoolDays, percent: formatPercent(card.attendancePercentage) }) : '-'}</strong></td></tr>
          <tr>
            <td>{t('Remark of the class teacher')}</td>
            <td>
              {card.mayRemark && onChange && <Remark card={card} onChange={onChange} />}
              <span className={card.mayRemark && onChange ? 'd-none d-print-inline' : ''}>{card.remark || '-'}</span>
            </td>
          </tr>
        </tbody>
      </Table>
      <div className="small text-muted">
        {t('Grades')}: {rules?.gradeScale.map((b) => t('{grade} from {percent}%', { grade: b.grade, percent: b.minPercentage })).join(', ')}
      </div>
    </Paper>
  );
};
