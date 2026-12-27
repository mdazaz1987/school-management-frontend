import apiService from './api';
import { Attendance } from '../types';

type Status = Attendance['status'];

export interface RegisterDay {
  date: string;
  closed?: 'WEEKEND' | 'HOLIDAY' | null;
  /** The name of the holiday. */
  title?: string | null;
}

export interface RegisterLine {
  studentId: string;
  name: string;
  rollNumber?: string;
  admissionNumber?: string;
  /** No longer in this class. */
  left: boolean;
  /** By day; a day nobody marked is missing. */
  marks: Record<string, Status>;
  present: number;
  absent: number;
  late: number;
  halfDays: number;
  excused: number;
  percentage?: number | null;
}

export interface AttendanceRegisterMonth {
  classId: string;
  className: string;
  classTeacher: string;
  month: string; // yyyy-MM
  days: RegisterDay[];
  markedDays: number;
  students: RegisterLine[];
}

export interface ClassDay {
  classId: string;
  className: string;
  students: number;
  marked: number;
  present: number;
  absent: number;
  late: number;
  halfDays: number;
  excused: number;
  /** Who should still take it. */
  takers: string[];
}

export interface MissingStudent {
  studentId: string;
  name: string;
  rollNumber?: string;
  classId: string;
  className: string;
  status: Status;
  remarks?: string;
  contact?: string;
  phone?: string;
}

export interface AttendanceDayOfSchool {
  day: RegisterDay;
  classes: ClassDay[];
  missing: MissingStudent[];
}

export const attendanceRegisterService = {
  month: (classId: string, month: string) => apiService.get<AttendanceRegisterMonth>(`/attendance/register/${classId}`, { month }),
  day: (date: string) => apiService.get<AttendanceDayOfSchool>('/attendance/day', { date }),
};
