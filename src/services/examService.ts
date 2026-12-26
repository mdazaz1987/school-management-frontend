import apiService from './api';
import { Exam } from '../types';

const normalizeExam = (e: any): Exam => ({
  ...e,
  totalMarks: Number(e.totalMarks ?? 0),
  passingMarks: e.passingMarks ?? undefined,
  isPublished: !!e.resultsPublished,
});

const toPayload = ({ isPublished, mayMark, mayPublish, ...data }: Partial<Exam>) => data;

/** A correction of marks that were already entered; without marks where the student was absent or had none. */
export interface MarkChange {
  at: string;
  byName?: string;
  from?: number | null;
  fromAbsent: boolean;
  to?: number | null;
  toAbsent: boolean;
  published: boolean;
}

export interface MarksheetRow {
  studentId: string;
  studentName: string;
  rollNumber?: string;
  admissionNumber?: string;
  marksObtained?: number | null;
  absent?: boolean;
  remarks?: string;
  percentage?: number | null;
  grade?: string;
  status?: string;
  resultId?: string;
  changes?: MarkChange[];
}

export interface StudentResult {
  id?: string;
  examId?: string;
  examName: string;
  examDate?: string;
  subjectName?: string;
  marksObtained?: number | null;
  totalMarks: number;
  percentage?: number | null;
  grade?: string;
  status?: string;
  remarks?: string;
  absent?: boolean;
}

export const examService = {
  list: async (params?: { classId?: string; academicYear?: string }) =>
    ((await apiService.get<any[]>('/exams', params)) || []).map(normalizeExam),
  getById: async (id: string) => normalizeExam(await apiService.get<any>(`/exams/${id}`)),
  create: async (data: Partial<Exam>) => normalizeExam(await apiService.post<any>('/exams', toPayload(data))),
  /** The papers of one exam: all of them or none. */
  createAll: async (papers: Partial<Exam>[]) => (await apiService.post<any[]>('/exams/bulk', papers.map(toPayload))).map(normalizeExam),
  update: async (id: string, data: Partial<Exam>) => normalizeExam(await apiService.put<any>(`/exams/${id}`, toPayload(data))),
  remove: (id: string) => apiService.delete<void>(`/exams/${id}`),
  marksheet: (id: string) => apiService.get<MarksheetRow[]>(`/exams/${id}/marksheet`),
  saveMarks: (id: string, rows: { studentId: string; marksObtained?: number | null; absent?: boolean; remarks?: string }[]) =>
    apiService.post<any>(`/exams/${id}/results/bulk`, rows),
  publishResults: (id: string) => apiService.put<any>(`/exams/${id}/publish-results`, {}),
  getStats: (id: string) => apiService.get<any>(`/exams/${id}/stats`),
  resultsOfStudent: (studentId: string) => apiService.get<StudentResult[]>(`/exams/students/${studentId}/results`),
};
