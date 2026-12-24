import React, { useState } from 'react';
import { Alert, Button, Card } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { DiaryEntry, diaryService } from '../services/diaryService';
import { formatDate, isoDay, parseDate } from '../utils/format';
import { Empty, Loading } from './Page';

const DAYS_SHOWN = 7;
const move = (day: string, days: number) => {
  const date = parseDate(day)!;
  date.setDate(date.getDate() + days);
  return isoDay(date);
};

/** The diary of a class, a week at a time. The staff page adds buttons to the entries. */
export const DiaryView: React.FC<{ classId: string; version?: number; buttons?: (entry: DiaryEntry) => React.ReactNode }> = ({ classId, version, buttons }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const [until, setUntil] = useState(today);
  const from = move(until, 1 - DAYS_SHOWN);
  const { data, loading, error } = useLoad(() => diaryService.list(classId, from, until), [classId, from, until, version]);
  const days = Array.from(new Set((data || []).map((e) => e.date)));

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <Button size="sm" variant="outline-secondary" aria-label={t('Earlier')} title={t('Earlier')} onClick={() => setUntil(move(until, -DAYS_SHOWN))}><i className="bi bi-chevron-left"></i></Button>
        <strong>{formatDate(from)} - {formatDate(until)}</strong>
        <Button size="sm" variant="outline-secondary" aria-label={t('Later')} title={t('Later')} disabled={until >= today} onClick={() => setUntil(move(until, DAYS_SHOWN))}><i className="bi bi-chevron-right"></i></Button>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {loading && !data ? <Loading /> : !error && days.length === 0 && <Empty icon="bi-journal-text">{t('Nothing has been written for these days')}</Empty>}
      {days.map((day) => (
        <Card key={day} className="border-0 shadow-sm mb-3">
          <Card.Header className="bg-white"><h5 className="mb-0">{parseDate(day)?.toLocaleDateString(undefined, { weekday: 'long' })}, {formatDate(day)}</h5></Card.Header>
          <Card.Body>
            {data!.filter((e) => e.date === day).map((e, i) => (
              <div key={e.id} className={i ? 'border-top pt-3 mt-3' : ''}>
                <div className="d-flex justify-content-between gap-2">
                  <div>
                    <strong>{e.subject || t('For the whole class')}</strong> <span className="small text-muted">{e.authorName}</span>
                  </div>
                  <div className="text-nowrap">{buttons?.(e)}</div>
                </div>
                {([['Taught today', e.taught], ['Homework', e.homework], ['Note', e.note]] as const).map(([label, text]) => text && (
                  <div key={label}><span className="text-muted">{t(label)}:</span> <span style={{ whiteSpace: 'pre-wrap' }}>{text}</span></div>
                ))}
              </div>
            ))}
          </Card.Body>
        </Card>
      ))}
    </>
  );
};
