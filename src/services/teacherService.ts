import apiService from './api';
import { Credential } from '../components/CredentialsModal';
import { uploadFile } from './uploads';
import { PageResponse, Teacher } from '../types';

export interface TeacherPeriod {
  classId: string;
  className: string;
  day: string;
  period: string;
  startTime: string;
  endTime: string;
  subjectName?: string;
  room?: string;
  periodType: string;
}

export interface EnrichedStudent {
  id: string;
  name: string;
  rollNo?: string;
  studentClass?: string;
  section?: string;
  email?: string;
  attendance?: number | null;
  avgGrade?: number | null;
}

export interface TeacherInput extends Partial<Omit<Teacher, 'gender'>> {
  gender?: string;
  password?: string;
}

const toPayload = ({ firstName, lastName, email, password, schoolId, isPrincipal, isActive, ...teacher }: TeacherInput) => ({
  user: { firstName, lastName, email, schoolId, password: password || undefined },
  teacher: {
    ...teacher,
    gender: teacher.gender || undefined,
    dateOfBirth: teacher.dateOfBirth || undefined,
    joiningDate: teacher.joiningDate || undefined,
    principal: !!isPrincipal,
  },
});

// Normalize backend payloads that may return `active` instead of `isActive`
const normalizeTeacher = (t: any): Teacher => ({
  ...t,
  isActive: t?.isActive ?? t?.active ?? false,
  isPrincipal: !!(t?.isPrincipal ?? t?.principal),
});


export const teacherService = {
  /** All teachers of the school, also those who left. A school has few enough of them for one page. */
  list: async (): Promise<Teacher[]> =>
    ((await apiService.get<PageResponse<any>>('/teachers', { size: 2000 })).content || []).map(normalizeTeacher),

  // Session-scoped teacher profile
  async getMyProfile(): Promise<any> {
    return apiService.get(`/teacher/profile`);
  },
  async getSubmissionAttachmentBlob(assignmentId: string, submissionId: string, filename: string): Promise<Blob> {
    return apiService.blob(`/assignments/${assignmentId}/submissions/${submissionId}/attachments/${encodeURIComponent(filename)}`);
  },
  // Admin CRUD operations
  async getTeacherById(id: string): Promise<Teacher> {
    const data = await apiService.get<any>(`/teachers/${id}`);
    return normalizeTeacher(data);
  },

  createTeacher: (data: TeacherInput): Promise<{ teacher: { id: string }; credentialsCreated: Credential[] }> => apiService.post('/teachers', toPayload(data)),

  async updateTeacher(id: string, data: TeacherInput): Promise<Teacher> {
    return normalizeTeacher(await apiService.put<any>(`/teachers/${id}`, toPayload(data)));
  },

  async deleteTeacher(id: string): Promise<void> {
    return apiService.delete(`/teachers/${id}`);
  },

  async activateTeacher(id: string): Promise<Teacher> {
    const resp = await apiService.post<any>(`/teachers/${id}/activate`, {});
    return normalizeTeacher(resp);
  },

  // Teacher dashboard
  async getDashboardStats(): Promise<{
    totalClasses: number;
    totalStudents: number;
    totalAssignments: number;
    pendingGrading: number;
    todayClasses: number;
    attendanceToday?: number | null;
  }> {
    return apiService.get('/teacher/dashboard/stats');
  },

  async getRecentSubmissions(limit = 5): Promise<Array<{
    submissionId: string;
    assignmentId: string;
    assignmentTitle: string;
    studentId: string;
    studentName: string;
    classId: string;
    className: string;
    section: string;
    submittedAt: string;
    status: string;
  }>> {
    return apiService.get(`/teacher/recent-submissions`, { limit });
  },

  // Teacher Portal - Classes
  getMyClasses: () => apiService.get<any[]>('/teacher/classes'),

  getMySubjects: () => apiService.get<any[]>('/teacher/my-subjects'),

  getMyStudents: () => apiService.get<any[]>('/teacher/my-students'),

  getTimetable: () => apiService.get<TeacherPeriod[]>('/teacher/timetable'),

  async getClassDetails(classId: string): Promise<any> {
    return apiService.get(`/teacher/classes/${classId}`);
  },

  async getClassStudents(classId: string): Promise<any[]> {
    return apiService.get(`/teacher/classes/${classId}/students`);
  },

  /** Students with their attendance and average. Both are null while there is nothing to count. */
  getEnrichedClassStudents: (classId: string) =>
    apiService.get<EnrichedStudent[]>(`/teacher/classes/${classId}/students/enriched`),

  // Teacher Portal - Assignments
  getMyAssignments: () => apiService.get<any[]>('/teacher/assignments'),

  async getClassAssignments(classId: string): Promise<any[]> {
    return apiService.get(`/teacher/classes/${classId}/assignments`);
  },

  async createAssignment(assignment: any): Promise<any> {
    return apiService.post('/teacher/assignments', assignment);
  },

  async updateAssignment(assignmentId: string, assignment: any): Promise<any> {
    return apiService.put(`/teacher/assignments/${assignmentId}`, assignment);
  },

  async getAssignmentDetail(assignmentId: string): Promise<any> {
    return apiService.get(`/teacher/assignments/${assignmentId}`);
  },

  async deleteAssignment(assignmentId: string): Promise<void> {
    return apiService.delete(`/teacher/assignments/${assignmentId}`);
  },

  uploadAssignmentAttachment: (assignmentId: string, file: File) =>
    uploadFile<any>(`/teacher/assignments/${assignmentId}/attachments`, file),

  // List teacher-provided attachments for an assignment
  async listAssignmentAttachments(assignmentId: string): Promise<string[]> {
    return apiService.get(`/assignments/${assignmentId}/attachments`);
  },

  // Download an attachment as Blob
  async getAssignmentAttachmentBlob(assignmentId: string, filename: string): Promise<Blob> {
    return apiService.blob(`/assignments/${assignmentId}/attachments/${encodeURIComponent(filename)}`);
  },

  getAssignmentSubmissions: (assignmentId: string) =>
    apiService.get<any[]>(`/teacher/assignments/${assignmentId}/submissions`),

  async gradeSubmission(submissionId: string, marks: number, feedback: string): Promise<any> {
    return apiService.put(`/teacher/submissions/${submissionId}/grade`, { marks, feedback });
  },

  // Teacher Portal - Attendance
  async recordAttendance(classId: string, attendance: any): Promise<any> {
    return apiService.post(`/teacher/classes/${classId}/attendance`, attendance);
  },

  async getClassAttendance(classId: string, startDate?: string, endDate?: string): Promise<any[]> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return apiService.get(`/teacher/classes/${classId}/attendance?${params.toString()}`);
  },

  async updateAttendance(attendanceId: string, attendance: any): Promise<any> {
    return apiService.put(`/teacher/attendance/${attendanceId}`, attendance);
  },

  async checkAttendanceAuthorization(classId: string, date: string): Promise<{ allowed: boolean; rule?: string; firstPeriod?: any }> {
    const params = new URLSearchParams({ date });
    return apiService.get(`/teacher/classes/${classId}/attendance/authorization?${params.toString()}`);
  },

};
