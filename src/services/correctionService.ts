import apiService from './api';
import { Attendance } from '../types';

export interface AttendanceCorrection {
  id: string;
  studentId: string;
  studentName?: string;
  date: string;
  currentStatus?: string;
  desiredStatus: string;
  reason: string;
  requestedByRole?: string;
  status: string;
  createdAt?: string;
}

/** Requests to correct a day of attendance. */
export const correctionService = {
  request: (data: { studentId: string; date: string; requestedStatus: Attendance['status']; reason: string }) =>
    apiService.post<AttendanceCorrection>('/attendance/corrections', data),
  ofStudent: (studentId: string) => apiService.get<AttendanceCorrection[]>('/attendance/corrections', { studentId }),
  pending: (as: 'teacher' | 'admin') => apiService.get<AttendanceCorrection[]>(`/attendance/corrections/${as}/pending`),
  decide: (as: 'teacher' | 'admin', id: string, approve: boolean) =>
    apiService.put<AttendanceCorrection>(`/attendance/corrections/${id}/${as}/decision?approve=${approve}`, {}),
};
