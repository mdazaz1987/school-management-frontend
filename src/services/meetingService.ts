import apiService from './api';

export interface Meeting {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  slotMinutes: number;
  /** Empty: for every class. */
  classIds: string[];
  place?: string;
  note?: string;
}

export interface Booking {
  id: string;
  meetingId: string;
  teacherId: string;
  teacherName: string;
  studentId: string;
  studentName: string;
  className?: string;
  parentName?: string;
  time: string;
  note?: string;
}

export interface TeacherSlots {
  teacherId: string;
  teacherName: string;
  classTeacher: boolean;
  subjects: string[];
  slots: { time: string; free: boolean }[];
  booking?: Booking | null;
}

export const meetingService = {
  list: () => apiService.get<Meeting[]>('/meetings'),
  create: (meeting: Partial<Meeting>) => apiService.post<Meeting>('/meetings', meeting),
  remove: (id: string) => apiService.delete<void>(`/meetings/${id}`),
  slots: (id: string, studentId: string) => apiService.get<TeacherSlots[]>(`/meetings/${id}/slots`, { studentId }),
  bookings: (id: string) => apiService.get<Booking[]>(`/meetings/${id}/bookings`),
  book: (id: string, booking: { studentId: string; teacherId: string; time: string }) => apiService.post<Booking>(`/meetings/${id}/bookings`, booking),
  cancel: (id: string, bookingId: string) => apiService.delete<void>(`/meetings/${id}/bookings/${encodeURIComponent(bookingId)}`),
};
