import apiService from './api';

export interface DiaryEntry {
  id: string;
  classId: string;
  date: string;
  subject?: string;
  authorUserId: string;
  authorName: string;
  taught?: string;
  homework?: string;
  note?: string;
}

export const diaryService = {
  list: (classId: string, from: string, to: string) => apiService.get<DiaryEntry[]>('/diary', { classId, from, to }),
  save: ({ id, ...entry }: Partial<DiaryEntry>) =>
    id ? apiService.put<DiaryEntry>(`/diary/${id}`, entry) : apiService.post<DiaryEntry>('/diary', entry),
  remove: (id: string) => apiService.delete<void>(`/diary/${id}`),
};
