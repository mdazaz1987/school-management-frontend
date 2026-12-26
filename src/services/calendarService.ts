import apiService from './api';
import { Exam } from '../types';
import { daysUntil, shortTime } from '../utils/format';
import { examService } from './examService';

export interface CalendarEvent {
  id: string;
  title: string;
  type: 'HOLIDAY' | 'EVENT';
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  description?: string;
}

export type CalendarEventInput = Omit<CalendarEvent, 'id'>;

/** Holidays typed in Settings are shown in the calendar, but changed in Settings. */
export const isFromSettings = (event: CalendarEvent) => event.id.startsWith('settings:');

/** A line of the school calendar: a holiday, an event, or all papers of one exam on one day. */
export interface CalendarEntry extends Omit<CalendarEvent, 'type'> {
  type: CalendarEvent['type'] | 'EXAM';
}

/** The class is named when the reader has more than one. */
export function examEntries(exams: Exam[]): CalendarEntry[] {
  const manyClasses = new Set(exams.map((e) => e.classId)).size > 1;
  const days = new Map<string, Exam[]>();
  exams.filter((e) => e.examDate).forEach((e) => {
    const key = `${e.examDate} ${e.name}`;
    days.set(key, [...(days.get(key) || []), e]);
  });
  return Array.from(days, ([key, papers]) => ({
    id: `exam:${key}`,
    title: papers[0].name,
    type: 'EXAM' as const,
    startDate: papers[0].examDate,
    description: [...papers]
      .sort((a, b) => (a.className || '').localeCompare(b.className || '', undefined, { numeric: true }) || (a.startTime || '').localeCompare(b.startTime || ''))
      .map((e) => [manyClasses && e.className, e.subjectName, e.startTime && shortTime(e.startTime)].filter(Boolean).join(' '))
      .join(', '),
  }));
}

const byStart = (a: { startDate: string }, b: { startDate: string }) => a.startDate.localeCompare(b.startDate);

export const calendarService = {
  list: async () => ((await apiService.get<CalendarEvent[]>('/calendar')) || []).sort(byStart),

  /** Holidays and events, with the exams for everybody who may see some. */
  async all(withExams: boolean): Promise<CalendarEntry[]> {
    const [events, exams] = await Promise.all([this.list(), withExams ? examService.list() : []]);
    return [...events, ...examEntries(exams)].sort(byStart);
  },

  /** What is going on now or starts within the given days. */
  async upcoming(days = 60, timeZone?: string): Promise<CalendarEvent[]> {
    return (await this.list()).filter(
      (e) => (daysUntil(e.endDate || e.startDate, timeZone) ?? -1) >= 0 && (daysUntil(e.startDate, timeZone) ?? days + 1) <= days
    );
  },

  create: (event: CalendarEventInput) => apiService.post<CalendarEvent>('/calendar', event),
  update: (id: string, event: CalendarEventInput) => apiService.put<CalendarEvent>(`/calendar/${id}`, event),
  remove: (id: string) => apiService.delete<void>(`/calendar/${id}`),
};
