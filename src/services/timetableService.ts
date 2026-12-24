import apiService from './api';
import { Timetable, TimetableEntry } from '../types';

const ensureSeconds = (t?: string): string | undefined => {
  if (!t) return t;
  // Convert HH:mm to HH:mm:00 if needed
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
  return t;
};

// Helpers
const normalizeTimetable = (t: any): Timetable => {
  return {
    id: t.id,
    schoolId: t.schoolId,
    classId: t.classId,
    section: t.section,
    academicYear: t.academicYear,
    term: t.term,
    entries: (t.entries || []).map((e: any) => ({
      day: e.day,
      period: e.period,
      startTime: e.startTime,
      endTime: e.endTime,
      subjectId: e.subjectId,
      subjectName: e.subjectName,
      teacherId: e.teacherId,
      teacherName: e.teacherName,
      room: e.room,
      periodType: e.periodType,
    })),
    isActive: t.isActive ?? t.active ?? false,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  } as Timetable;
};

export type TimetableInput = Pick<Timetable, 'schoolId' | 'classId' | 'section' | 'academicYear' | 'term' | 'entries'>;

const toPayload = (data: TimetableInput) => ({
  ...data,
  entries: data.entries.map((e) => ({ ...e, startTime: ensureSeconds(e.startTime), endTime: ensureSeconds(e.endTime) })),
});

export const timetableService = {
  async list(params?: { schoolId?: string; academicYear?: string }): Promise<Timetable[]> {
    const data = await apiService.get<any[]>('/timetables', params);
    return (data || []).map(normalizeTimetable);
  },

  async getById(id: string): Promise<Timetable> {
    const data = await apiService.get<any>(`/timetables/${id}`);
    return normalizeTimetable(data);
  },

  async getByClass(classId: string, section?: string): Promise<Timetable> {
    const params: any = {};
    if (section) params.section = section;
    const data = await apiService.get<any>(`/timetables/class/${classId}`, params);
    return normalizeTimetable(data);
  },

  create: async (data: TimetableInput) => normalizeTimetable(await apiService.post<any>('/timetables', toPayload(data))),
  update: async (id: string, data: TimetableInput) => normalizeTimetable(await apiService.put<any>(`/timetables/${id}`, toPayload(data))),

  async remove(id: string): Promise<{ success: boolean; message: string }> {
    return apiService.delete(`/timetables/${id}`);
  },

  async toggleActive(id: string): Promise<{ success: boolean; message: string }> {
    return apiService.put(`/timetables/${id}/toggle-active`, {});
  },
};
