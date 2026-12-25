import apiService from './api';
import { Notification, NotificationCreateRequest } from '../types';

const normalize = (n: any): Notification => ({ ...n, isRead: n.read ?? n.isRead ?? false });

export interface NotificationPreferences {
  emailNotifications: boolean;
  assignmentReminders: boolean;
  gradeUpdates: boolean;
  attendanceAlerts: boolean;
  feeReminders: boolean;
  systemAnnouncements: boolean;
}

export const NOTIFICATIONS_CHANGED = 'notifications-changed';
const changed = <T>(result: T): T => {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
  return result;
};

export const notificationService = {
  /** What was sent: for the office everything in the school, for a teacher their own. */
  getSent: async () => ((await apiService.get<any[]>('/notifications/sent')) || []).map(normalize),
  getMyNotifications: async () => ((await apiService.get<any[]>('/notifications/my-notifications')) || []).map(normalize),
  getUnreadCount: async () => (await apiService.get<{ count: number }>('/notifications/unread-count')).count || 0,
  create: (data: NotificationCreateRequest) => apiService.post<Notification>('/notifications', data),
  markAsRead: async (id: string) => changed(await apiService.put<any>(`/notifications/${id}/mark-read`, {})),
  markAsUnread: async (id: string) => changed(await apiService.put<any>(`/notifications/${id}/mark-unread`, {})),
  markAllAsRead: async () => changed(await apiService.put<any>('/notifications/mark-all-read', {})),
  deleteNotification: async (id: string) => changed(await apiService.delete<any>(`/notifications/${id}`)),
  getPreferences: () => apiService.get<NotificationPreferences>('/notifications/preferences'),
  updatePreferences: (data: NotificationPreferences) =>
    apiService.put<NotificationPreferences>('/notifications/preferences', data),
};
