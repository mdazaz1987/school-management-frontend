import { Leave } from '../services/leaveService';
import { Attendance, SchoolRules } from '../types';
import { addDays, isoDay, parseDate } from './format';

export type DayKind = Attendance['status'] | 'HOLIDAY' | 'OFF' | 'NONE';

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

type Closing = Pick<SchoolRules, 'holidays' | 'weekendDays'>;

/** The twelve months ("2026-04") of the academic year that contains the day. */
export function yearMonths(startMonth: number, day: string): string[] {
  const [year, month] = day.split('-').map(Number);
  const first = month < startMonth ? year - 1 : year;
  return Array.from({ length: 12 }, (_, i) => isoDay(new Date(first, startMonth - 1 + i, 1)).slice(0, 7));
}

export function daysOfMonth(month: string): string[] {
  const [y, m] = month.split('-').map(Number);
  return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
}

/** Empty places before the first day, in a week that starts on Monday. */
export const daysBefore = (month: string) => (parseDate(`${month}-01`)!.getDay() + 6) % 7;

export function closedOn(day: string, rules?: Closing | null): 'HOLIDAY' | 'OFF' | null {
  if (rules?.holidays?.includes(day)) return 'HOLIDAY';
  return rules?.weekendDays?.includes(WEEKDAYS[parseDate(day)!.getDay()]) ? 'OFF' : null;
}

/** What each day was: the mark when there is one, then closed days, then approved leave that is still to come. */
export function dayKinds(marks: Pick<Attendance, 'date' | 'status'>[], rules?: Closing | null, leaves: Leave[] = []) {
  const byDay = new Map(marks.map((a) => [a.date, a.status]));
  const approved = leaves.filter((l) => /^(TEACHER|ADMIN)_APPROVED$/.test(l.status) && !isHalfDay(l));
  return (day: string): DayKind => byDay.get(day) || closedOn(day, rules)
    || (approved.some((l) => l.startDate <= day && day <= l.endDate) ? 'EXCUSED' : 'NONE');
}

export const isHalfDay = (l: Pick<Leave, 'dayPart'>) => l.dayPart === 'MORNING' || l.dayPart === 'AFTERNOON';

/** The day itself, or the next one with school. */
export function nextSchoolDay(day: string, rules?: Closing | null): string {
  let next = day;
  for (let i = 0; i < 60 && closedOn(next, rules); i++) next = addDays(next, 1);
  return closedOn(next, rules) ? day : next;
}
