import apiService from './api';
import { uploadFile } from './uploads';
import { Teacher, TeacherCreateRequest, PageResponse, PageRequest } from '../types';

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

// Normalize backend payloads that may return `active` instead of `isActive`
const normalizeTeacher = (t: any): Teacher => ({
  ...t,
  isActive: t?.isActive ?? t?.active ?? false,
});


export const teacherService = {
  // Session-scoped teacher profile
  async getMyProfile(): Promise<any> {
    return apiService.get(`/teacher/profile`);
  },
  async getSubmissionAttachmentBlob(assignmentId: string, submissionId: string, filename: string): Promise<Blob> {
    return apiService.blob(`/assignments/${assignmentId}/submissions/${submissionId}/attachments/${encodeURIComponent(filename)}`);
  },
  // Admin CRUD operations
  async getAllTeachers(params?: PageRequest): Promise<PageResponse<Teacher>> {
    const queryParams = new URLSearchParams();
    if (params?.page !== undefined) queryParams.append('page', params.page.toString());
    if (params?.size) queryParams.append('size', params.size.toString());
    if (params?.sort) queryParams.append('sort', params.sort);
    
    const page = await apiService.get<PageResponse<any>>(`/teachers?${queryParams.toString()}`);
    return {
      ...page,
      content: (page.content || []).map(normalizeTeacher),
    } as PageResponse<Teacher>;
  },

  async getTeacherById(id: string): Promise<Teacher> {
    const data = await apiService.get<any>(`/teachers/${id}`);
    return normalizeTeacher(data);
  },

  async getTeacherByEmployeeId(employeeId: string): Promise<Teacher> {
    const data = await apiService.get<any>(`/teachers/employee/${employeeId}`);
    return normalizeTeacher(data);
  },

  async getTeachersBySchool(schoolId: string): Promise<Teacher[]> {
    const list = await apiService.get<any[]>(`/teachers/school/${schoolId}`);
    return list.map(normalizeTeacher);
  },

  async searchTeachers(name: string): Promise<Teacher[]> {
    const list = await apiService.get<any[]>(`/teachers/search?name=${encodeURIComponent(name)}`);
    return list.map(normalizeTeacher);
  },

  async getTeachersBySubject(subjectId: string): Promise<Teacher[]> {
    const list = await apiService.get<any[]>(`/teachers/subject/${subjectId}`);
    return list.map(normalizeTeacher);
  },

  async createTeacher(data: TeacherCreateRequest): Promise<any> {
    const payload = {
      user: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        schoolId: data.schoolId,
        password: data.teacherPassword,
      },
      teacher: {
        employeeId: data.employeeId,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        bloodGroup: (data as any).bloodGroup,
        nationality: (data as any).nationality,
        maritalStatus: (data as any).maritalStatus,
        address: {
          street: [data.addressLine1, data.addressLine2].filter(Boolean).join(' ').trim() || undefined,
          city: data.city || undefined,
          state: data.state || undefined,
          zipCode: data.zipCode || undefined,
        },
        qualificationInfo: {
          highestDegree: (data as any).highestDegree,
          university: (data as any).university,
          yearOfPassing: (data as any).yearOfPassing,
          certifications: (data as any).certifications,
          specializations: (data as any).specializations,
          percentage: (data as any).percentage,
        },
        employmentInfo: {
          designation: (data as any).designation,
          department: (data as any).department,
          salary: (data as any).salary,
          employmentType: (data as any).employmentType,
          totalExperience: (data as any).totalExperience,
          previousSchool: (data as any).previousSchoolEmployment,
          achievements: (data as any).achievements,
          bankAccountNumber: (data as any).bankAccountNumber,
          bankName: (data as any).bankName,
          ifscCode: (data as any).ifscCode,
          panNumber: (data as any).panNumber,
        },
        subjectIds: (data as any).subjectIds,
        classIds: (data as any).classIds,
        joiningDate: (data as any).joiningDate,
        customFields: (data as any).customFields,
      },
    };
    
    return apiService.post('/teachers', payload);
  },

  async updateTeacher(id: string, data: any): Promise<Teacher> {
    const payload = {
      user: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
      },
      teacher: {
        employeeId: data.employeeId,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        bloodGroup: data.bloodGroup,
        nationality: data.nationality,
        maritalStatus: data.maritalStatus,
        address: {
          street: [data.addressLine1, data.addressLine2].filter(Boolean).join(' ').trim() || undefined,
          city: data.city || undefined,
          state: data.state || undefined,
          zipCode: data.zipCode || undefined,
        },
        qualificationInfo: {
          highestDegree: data.highestDegree,
          university: data.university,
          yearOfPassing: data.yearOfPassing,
          certifications: data.certifications,
          specializations: data.specializations,
          percentage: data.percentage,
        },
        employmentInfo: {
          designation: data.designation,
          department: data.department,
          salary: data.salary,
          employmentType: data.employmentType,
          totalExperience: data.totalExperience,
          previousSchool: data.previousSchoolEmployment,
          achievements: data.achievements,
          bankAccountNumber: data.bankAccountNumber,
          bankName: data.bankName,
          ifscCode: data.ifscCode,
          panNumber: data.panNumber,
        },
        subjectIds: data.subjectIds,
        classIds: data.classIds,
        joiningDate: data.joiningDate,
        customFields: data.customFields,
      },
    };
    const resp = await apiService.put<any>(`/teachers/${id}`, payload);
    return normalizeTeacher(resp);
  },

  async partialUpdateTeacher(id: string, updates: Partial<Teacher>): Promise<Teacher> {
    const resp = await apiService.patch<any>(`/teachers/${id}`, updates);
    return normalizeTeacher(resp);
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
