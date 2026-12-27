import React from 'react';
import { useLang } from '../contexts/LangContext';
import { AttendanceMonth } from '../services/attendanceService';
import { DayKind, dayKinds, daysBefore, daysOfMonth } from '../utils/attendanceYear';
import { formatDate, formatMonth, formatPercent, parseDate } from '../utils/format';

const KINDS: { kind: DayKind; label: string }[] = [
  { kind: 'PRESENT', label: 'Present' },
  { kind: 'ABSENT', label: 'Absent' },
  { kind: 'LATE', label: 'Late' },
  { kind: 'EXCUSED', label: 'Leave' },
  { kind: 'HALF_DAY', label: 'Half Day' },
  { kind: 'HOLIDAY', label: 'Holiday' },
  { kind: 'OFF', label: 'Weekly off' },
];

// 1 January 2024 was a Monday
const WEEK = Array.from({ length: 7 }, (_, i) => parseDate(`2024-01-0${i + 1}`)!.toLocaleDateString(undefined, { weekday: 'narrow' }));

interface YearCalendarProps {
  months: string[];
  summary: AttendanceMonth[];
  kindOf: ReturnType<typeof dayKinds>;
  today: string;
  onMonth: (month: string) => void;
}

/** Every day of the academic year in the colour of what it was. The list of a month says the same in words. */
export const YearCalendar: React.FC<YearCalendarProps> = ({ months, summary, kindOf, today, onMonth }) => {
  const { t } = useLang();
  const label = (kind: DayKind) => KINDS.find((k) => k.kind === kind)?.label;
  return (
    <>
      <div className="d-flex flex-wrap gap-3 small mb-3">
        {KINDS.map((k) => <span key={k.kind} className="d-inline-flex align-items-center gap-1"><i className={`day-cell day-key day-${k.kind}`}></i>{t(k.label)}</span>)}
      </div>
      <div className="year-calendar">
        {months.map((month) => (
          <section key={month}>
            <button type="button" className="year-month" onClick={() => onMonth(month)}>
              <strong>{formatMonth(month)}</strong>
              <span className="text-muted">{formatPercent(summary.find((s) => s.month === month)?.attendancePercentage, '')}</span>
            </button>
            <div className="year-days">
              {WEEK.map((d, i) => <span key={i} className="text-muted" aria-hidden>{d}</span>)}
              {daysOfMonth(month).map((day, i) => {
                const kind = kindOf(day);
                const text = [formatDate(day), label(kind) && t(label(kind)!)].filter(Boolean).join(': ');
                return (
                  <span
                    key={day}
                    title={text}
                    aria-label={text}
                    role="img"
                    className={`day-cell day-${kind}${day === today ? ' day-today' : ''}`}
                    style={i === 0 ? { gridColumnStart: daysBefore(month) + 1 } : undefined}
                  >
                    {i + 1}
                  </span>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
};
