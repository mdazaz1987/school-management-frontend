import apiService from './api';
import { Attendance, Student } from '../types';

export interface ParentDashboardResponse {
  totalChildren: number;
  currency?: string;
  children: Array<{
    studentId: string;
    studentName: string;
    className: string;
    pendingAssignments: number;
    attendancePercentage?: number | null;
    averageGrade?: number | null;
    pendingFees?: number;
    upcomingExams?: number;
  }>;
}

export interface AttendanceSummary {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  halfDays: number;
  excusedDays: number;
  attendancePercentage?: number | null;
  minAttendancePercentage?: number;
  records: Attendance[];
}

export interface GradesSummary {
  totalAssignments: number;
  gradedAssignments: number;
  pendingGrading: number;
  /** Percent; null while nothing is marked. */
  averageMarks?: number | null;
  /** Percent over the published exams of this academic year; null while there are none. */
  examAverage?: number | null;
  subjectGrades: Array<{ subject: string; totalMarks: number; maxMarks: number; percentage?: number | null; assignmentCount: number }>;
}

export const parentService = {
  getDashboard: () => apiService.get<ParentDashboardResponse>('/parent/dashboard'),
  getMyChildren: () => apiService.get<Student[]>('/parent/children'),
  getChildAttendance: (childId: string, startDate?: string, endDate?: string) =>
    apiService.get<AttendanceSummary>(`/parent/children/${childId}/attendance`, {
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    }),
  getChildPerformance: (childId: string) => apiService.get<GradesSummary>(`/parent/children/${childId}/grades`),
  getChildAssignments: (childId: string) =>
    apiService.get<Array<{ assignment: any; submission: any | null }>>(`/parent/children/${childId}/assignments`),
};
