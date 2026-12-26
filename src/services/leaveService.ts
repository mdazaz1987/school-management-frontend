import apiService from './api';

export type LeaveType = 'SICK' | 'PERSONAL' | 'FAMILY' | 'OTHER';
export type TeacherLeaveType = 'PRIVILEGE' | 'SICK' | 'OTHER';

export interface LeaveRequest {
  startDate: string;
  endDate: string;
  reason: string;
  leaveType: string;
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

/** Someone who decides on requests: what waits for them, yes and no. */
const approver = (path: string) => ({
  pending: () => apiService.get<Leave[]>(`${path}/pending`),
  approve: (id: string, comments?: string) => apiService.put<Leave>(`${path}/${id}/approve`, { comments }),
  reject: (id: string, reason: string) => apiService.put<Leave>(`${path}/${id}/reject`, { reason }),
});

export const leaveService = {
  student: {
    apply: (data: LeaveRequest) => apiService.post<Leave>('/student/leave/apply', data),
    mine: () => apiService.get<Leave[]>('/student/leave/my-applications'),
    cancel: (id: string) => apiService.delete<void>(`/student/leave/${id}`),
  },
  parent: {
    apply: (data: LeaveRequest & { studentId: string }) => apiService.post<Leave>('/parent/leave/apply', data),
    history: (childId: string) => apiService.get<Leave[]>(`/parent/children/${childId}/leave-history`),
    cancel: (id: string) => apiService.delete<void>(`/parent/leave/${id}`),
    ...approver('/parent/leave'),
  },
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
