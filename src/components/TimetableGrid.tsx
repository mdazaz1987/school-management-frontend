import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { readable, shortTime } from '../utils/format';
import { Empty } from './Page';

export const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export interface GridPeriod {
  day: string;
  period?: string;
  startTime: string;
  endTime: string;
  subjectName?: string;
  teacherName?: string;
  className?: string;
  room?: string;
  periodType?: string;
}

const isTaught = (p: GridPeriod) => !['BREAK', 'LUNCH'].includes(p.periodType || '');

/** The day and time it is at the school, whatever the clock of this computer is set to. */
export function schoolClock(timeZone?: string): { day: string; time: string } {
  const now = new Date();
  const read = (options: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat('en-GB', { ...options, timeZone }).format(now);
    } catch {
      return new Intl.DateTimeFormat('en-GB', options).format(now);
    }
  };
  return { day: read({ weekday: 'long' }).toUpperCase(), time: read({ hour: '2-digit', minute: '2-digit', hour12: false }) };
}

export const TimetableGrid: React.FC<{ entries: GridPeriod[] }> = ({ entries }) => {
  const { t } = useLang();
  const { rules, today } = useSchool();
  const [clock, setClock] = useState(() => schoolClock(rules?.timezone));

  useEffect(() => {
    const tick = () => setClock(schoolClock(rules?.timezone));
    tick();
    const id = window.setInterval(tick, 60000);
    return () => window.clearInterval(id);
  }, [rules?.timezone]);

  const { days, slots } = useMemo(() => {
    const weekend = rules?.weekendDays || [];
    return {
      days: DAYS.filter((d) => entries.some((e) => e.day === d) || !weekend.includes(d)),
      slots: Array.from(new Set(entries.map((e) => `${shortTime(e.startTime)}-${shortTime(e.endTime)}`))).sort(),
    };
  }, [entries, rules]);

  if (entries.length === 0) return <Empty icon="bi-calendar3">{t('No timetable has been published yet')}</Empty>;
  const holiday = rules?.holidays?.includes(today);

  return (
    <>
      {holiday && <Alert variant="warning"><i className="bi bi-sun me-2"></i>{t('Today is a holiday. There are no classes.')}</Alert>}
      <Table responsive bordered className="mb-0 bg-white">
        <thead>
          <tr>
            <th>{t('Time')}</th>
            {days.map((d) => (
              <th key={d} className={`text-center ${d === clock.day ? 'table-primary' : ''}`}>{t(readable(d))}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {slots.map((slot) => {
            const [start, end] = slot.split('-');
            return (
              <tr key={slot}>
                <th className="text-nowrap">{start} - {end}</th>
                {days.map((d) => {
                  const found = entries.filter((e) => e.day === d && shortTime(e.startTime) === start && shortTime(e.endTime) === end);
                  const now = !holiday && d === clock.day && clock.time >= start && clock.time < end;
                  return (
                    <td key={d} className={now && found.length ? 'table-success' : ''}>
                      {found.map((p, i) => (
                        <div key={i} className="mb-1">
                          {isTaught(p) ? (
                            <>
                              <strong>{p.subjectName || t(readable(p.periodType))}</strong>
                              {p.className && <div className="small">{p.className}</div>}
                              {p.teacherName && <div className="small text-muted">{p.teacherName}</div>}
                              {p.room && <div className="small text-muted">{t('Room')} {p.room}</div>}
                            </>
                          ) : (
                            <span className="text-muted">{t(readable(p.periodType))}</span>
                          )}
                        </div>
                      ))}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
};
