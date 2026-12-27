import { smallerPhoto } from '../utils/photo';
import apiService from './api';
import { uploadFile } from './uploads';

export type LeaveType = 'SICK' | 'PERSONAL' | 'FAMILY' | 'OTHER';
export type TeacherLeaveType = 'PRIVILEGE' | 'SICK' | 'OTHER';

export type DayPart = 'FULL' | 'MORNING' | 'AFTERNOON';

export interface LeaveRequest {
  startDate: string;
  endDate: string;
  reason: string;
  leaveType: string;
  /** Only leave of students can be half a day. Missing is the full day. */
  dayPart?: DayPart | null;
}

export interface Leave extends LeaveRequest {
  id: string;
  studentId?: string;
  studentName?: string;
  className?: string;
  teacherId?: string;
  teacherName?: string;
  status: string;
  createdAt?: string;
  /** Name of the letter or doctor's note sent with it. */
  attachment?: string | null;
  parentComments?: string;
  teacherComments?: string;
  principalComments?: string;
  adminComments?: string;
  /** Set when the office decided otherwise than usual; see {@link withPay}. */
  paid?: boolean | null;
}

/** Leave of a teacher that costs no salary. Other leave is without pay unless the office says it is paid. */
export const withPay = (l: Leave) => l.paid ?? l.leaveType !== 'OTHER';

/** One teacher in the leave register, in days of this academic year. */
export interface LeaveRegisterLine {
  teacherId: string;
  teacherName: string;
  employeeId?: string;
  privilege: number;
  sick: number;
  other: number;
  unpaid: number;
  waiting: number;
}

export interface LeaveBalances {
  allowedPrivilege: number;
  allowedSick: number;
  usedPrivilege: number;
  usedSick: number;
  unpaid: number;
}

async function applyWith(url: string, { startDate, endDate, reason, leaveType, dayPart, studentId }: LeaveRequest & { studentId?: string }, file?: File): Promise<Leave> {
  const data = { studentId, startDate, endDate, reason, leaveType, dayPart: dayPart || 'FULL' };
  if (!file) return apiService.post<Leave>(url, data);
  return uploadFile<Leave>(url, file.type.startsWith('image/') ? await smallerPhoto(file) : file, data);
}

/** What a family does with the leave of a student: the student, or a parent for one child. */
export interface FamilyLeave {
  apply: (data: LeaveRequest, file?: File) => Promise<Leave>;
  mine: () => Promise<Leave[]>;
  cancel: (id: string) => Promise<void>;
}

/** Someone who decides on requests: what waits for them, yes and no. */
const approver = (path: string) => ({
  pending: () => apiService.get<Leave[]>(`${path}/pending`),
  approve: (id: string, comments?: string) => apiService.put<Leave>(`${path}/${id}/approve`, { comments }),
  reject: (id: string, reason: string) => apiService.put<Leave>(`${path}/${id}/reject`, { reason }),
});

export const leaveService = {
  student: {
    apply: (data: LeaveRequest, file?: File) => applyWith('/student/leave/apply', data, file),
    mine: () => apiService.get<Leave[]>('/student/leave/my-applications'),
    cancel: (id: string) => apiService.delete<void>(`/student/leave/${id}`),
  } as FamilyLeave,
  /** For one child of the parent. */
  ofChild: (studentId: string): FamilyLeave => ({
    apply: (data, file) => applyWith('/parent/leave/apply', { ...data, studentId }, file),
    mine: () => apiService.get<Leave[]>(`/parent/children/${studentId}/leave-history`),
    cancel: (id) => apiService.delete<void>(`/parent/leave/${id}`),
  }),
  /** Leave the children asked for, decided by a parent first. */
  parent: approver('/parent/leave'),
  file: (id: string) => apiService.blob(`/leave/${id}/file`),
  teacher: {
    apply: (data: LeaveRequest) => apiService.post<Leave>('/teacher/leave/apply', data),
    mine: () => apiService.get<Leave[]>('/teacher/leave/my-applications'),
    balances: () => apiService.get<LeaveBalances>('/teacher/leave/balances'),
    cancel: (id: string) => apiService.delete<void>(`/teacher/leave/mine/${id}`),
  },
  /** Leave of students, decided by their class teacher. */
  classTeacher: approver('/teacher/leave'),
  /** Leave of teachers, decided by the principal. */
  principal: approver('/principal/teacher/leave'),
  adminStudents: approver('/admin/leave'),
  register: () => apiService.get<LeaveRegisterLine[]>('/admin/teacher/leave/register'),
  adminTeachers: {
    ...approver('/admin/teacher/leave'),
    setPaid: (id: string, paid: boolean) => apiService.put<Leave>(`/admin/teacher/leave/${id}/with-pay`, { paid }),
    all: (status?: string) => apiService.get<Leave[]>('/admin/teacher/leave', status ? { status } : undefined),
  },
};
