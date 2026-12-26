import apiService, { toPage } from './api';
import { UserRole } from '../types';

export interface AdminStats {
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  totalAssignments: number;
  activeUsers: number;
}

export interface TodayAttendance {
  marked: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  half_day: number;
  totalStudents: number;
}

export interface UserAccount {
  id: string;
  username?: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  role: UserRole;
  roles: UserRole[];
  schoolId?: string;
  phone?: string;
  active: boolean;
  createdAt?: string;
}

export interface UserAccountInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: UserRole;
  schoolId?: string;
  password?: string;
}

export interface ResetResult {
  emailed: boolean;
  temporaryPassword?: string;
  message?: string;
}

export const adminService = {
  getSystemStats: () => apiService.get<AdminStats>('/admin/stats'),
  getTodayAttendance: () => apiService.get<TodayAttendance>('/admin/attendance/today'),

  async getUserByEmail(email: string): Promise<any | null> {
    try {
      return await apiService.get('/admin/users/by-email', { email });
    } catch (e: any) {
      if (e?.response?.status === 404) return null;
      throw e;
    }
  },

  listUsers: async (params: { page?: number; size?: number; role?: string; isActive?: boolean }) =>
    toPage<UserAccount>(await apiService.get<any>('/admin/users', params)),
  createUser: (data: UserAccountInput) => apiService.post<any>('/admin/users', data),
  updateUser: (id: string, data: Partial<UserAccountInput>) => apiService.put<any>(`/admin/users/${id}`, data),
  setUserActive: (id: string, active: boolean) =>
    apiService.put<any>(`/admin/users/${id}/${active ? 'activate' : 'deactivate'}`, {}),
  deleteUser: (id: string) => apiService.delete<void>(`/admin/users/${id}`),
  resetPassword: (id: string, newPassword?: string) =>
    apiService.post<ResetResult>(`/admin/users/${id}/reset-credentials`, { newPassword: newPassword || undefined }),
};
