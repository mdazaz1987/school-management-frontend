import apiService from './api';
import { daysUntil } from '../utils/format';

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

const byStart = (a: CalendarEvent, b: CalendarEvent) => a.startDate.localeCompare(b.startDate);

export const calendarService = {
  list: async () => ((await apiService.get<CalendarEvent[]>('/calendar')) || []).sort(byStart),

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
