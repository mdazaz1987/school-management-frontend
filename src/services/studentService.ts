import apiService, { toPage } from './api';
import { Credential } from '../components/CredentialsModal';
import { storedUser } from './session';
import { uploadFile } from './uploads';
import { Student, StudentCreateRequest, StudentUpdateRequest, PageResponse } from '../types';

// Helpers to build nested payloads expected by backend
const buildAddress = (d: Partial<StudentCreateRequest | StudentUpdateRequest>) => {
  const has = d.addressLine1 || d.addressLine2 || d.city || d.state || d.zipCode;
  if (!has) return undefined;
  // Backend expects User.Address { street, city, state, zipCode, country? }
  return {
    street: [d.addressLine1, d.addressLine2].filter(Boolean).join(', '),
    city: d.city || '',
    state: d.state || '',
    zipCode: d.zipCode || '',
  } as any;
};

// Normalize backend payload to frontend shape
const normalizeStudent = (s: any): Student => {
  const normalized: any = {
    ...s,
    isActive: s?.isActive ?? s?.active ?? false,
  };
  if (s?.address) {
    const a = s.address;
    // Map street -> addressLine1 for UI; keep existing if present
    normalized.address = {
      addressLine1: a.addressLine1 ?? a.street ?? '',
      addressLine2: a.addressLine2 ?? '',
      city: a.city ?? '',
      state: a.state ?? '',
      zipCode: a.zipCode ?? '',
    };
  }
  return normalized as Student;
};

const buildParentInfo = (d: Partial<StudentCreateRequest | StudentUpdateRequest>) => {
  const has = d.fatherName || d.fatherPhone || d.fatherEmail || d.fatherOccupation ||
              d.motherName || d.motherPhone || d.motherEmail || d.motherOccupation ||
              d.guardianName || d.guardianPhone || d.guardianEmail || d.guardianRelation;
  if (!has) return undefined;
  return {
    fatherName: d.fatherName || '',
    fatherPhone: d.fatherPhone || '',
    fatherEmail: d.fatherEmail || '',
    fatherOccupation: d.fatherOccupation || '',
    motherName: d.motherName || '',
    motherPhone: d.motherPhone || '',
    motherEmail: d.motherEmail || '',
    motherOccupation: d.motherOccupation || '',
    guardianName: d.guardianName || '',
    guardianPhone: d.guardianPhone || '',
    guardianEmail: d.guardianEmail || '',
    guardianRelation: d.guardianRelation || '',
  };
};

const buildAcademicInfo = (d: Partial<StudentCreateRequest | StudentUpdateRequest>) => {
  const has = d.previousSchool || d.previousClass || d.previousPercentage !== undefined || d.academicYear || d.stream;
  if (!has) return undefined;
  return {
    previousSchool: d.previousSchool || '',
    previousClass: d.previousClass || '',
    previousPercentage: d.previousPercentage,
    academicYear: d.academicYear || '',
    stream: d.stream || '',
  };
};

/** The part of the form that belongs to the student record, in the shape of the backend. */
const studentFields = (d: Partial<StudentCreateRequest>) => ({
  admissionNumber: d.admissionNumber,
  admissionDate: d.admissionDate || undefined,
  phone: d.phone,
  dateOfBirth: d.dateOfBirth || undefined,
  gender: d.gender || undefined,
  bloodGroup: d.bloodGroup,
  religion: d.religion,
  nationality: d.nationality,
  classId: d.classId,
  rollNumber: d.rollNumber,
  address: buildAddress(d),
  parentInfo: buildParentInfo(d),
  academicInfo: buildAcademicInfo(d),
  aadhaarNumber: d.aadhaarNumber,
  apaarId: d.apaarId,
  birthCertificateNumber: d.birthCertificateNumber,
  customFields: d.customFields,
});

export const studentService = {
  /** One page of the school's students, narrowed down by what is given. */
  async list(params: { page: number; size: number; query?: string; classId?: string; active?: boolean }): Promise<PageResponse<Student>> {
    return toPage(await apiService.get<any>('/students', params), normalizeStudent);
  },

  /**
   * Get students by class ID
   */
  async getStudentsByClass(classId: string): Promise<Student[]> {
    const data = await apiService.get<any[]>(`/students/class/${classId}`);
    return data.map(normalizeStudent);
  },

  /**
   * Get student by ID
   */
  async getStudentById(id: string): Promise<Student> {
    const data = await apiService.get<any>(`/students/${id}`);
    return normalizeStudent(data);
  },

  /**
   * Get masked Aadhaar value for a student (admin returns full via different endpoint; this always returns masked or null)
   */
  async getMaskedAadhaar(id: string): Promise<string | null> {
    try {
      const data = await apiService.get<{ maskedAadhaar: string | null }>(`/students/${id}/aadhaar/masked`);
      return (data as any)?.maskedAadhaar ?? null;
    } catch {
      return null;
    }
  },

  /**
   * Get student by admission number
   */
  async getStudentByAdmissionNumber(admissionNumber: string): Promise<Student> {
    const data = await apiService.get<any>(`/students/admission/${admissionNumber}`);
    return normalizeStudent(data);
  },

  /**
   * Get student by email
   */
  async getStudentByEmail(email: string): Promise<Student> {
    const data = await apiService.get<any>(`/students/email/${encodeURIComponent(email)}`);
    return normalizeStudent(data);
  },

  /**
   * Search students by name
   */
  async searchStudents(name: string): Promise<Student[]> {
    const data = await apiService.get<any[]>(`/students/search?name=${encodeURIComponent(name)}`);
    return data.map(normalizeStudent);
  },

  /**
   * Create a new student with password configuration options
   */
  async createStudentWithCredentials(options: {
    student: StudentCreateRequest;
    /** Not given: one is made up. */
    studentPassword?: string;
    createParentAccount?: boolean;
    parentAccountType?: 'father' | 'mother' | 'guardian';
    parentPassword?: string;
    sendEmailToParents?: boolean;
  }): Promise<{ student: Student; credentialsCreated: Credential[] }> {
    const { firstName, lastName, email, schoolId } = options.student;
    const response = await apiService.post<any>('/students', {
      student: { ...studentFields(options.student), schoolId },
      user: { firstName, lastName, email, schoolId, password: options.studentPassword },
      createParentAccount: !!options.createParentAccount,
      parentAccountType: options.parentAccountType,
      parentPassword: options.parentPassword,
      sendEmailToParent: !!options.sendEmailToParents,
    });
    return { student: normalizeStudent(response.student), credentialsCreated: response.credentialsCreated || [] };
  },

  /** Gives the father, mother or guardian a login, or adds the student to the one they have. */
  addParentAccount: (id: string, parentAccountType: string) =>
    apiService.post<{ credentialsCreated: Credential[] }>(`/students/${id}/parent-account`, { parentAccountType, sendEmailToParent: true }),

  /** Changes what is given; the rest stays. */
  async partialUpdateStudent(id: string, data: StudentUpdateRequest): Promise<Student> {
    const { firstName, lastName, email, isActive } = data;
    return normalizeStudent(await apiService.patch<any>(`/students/${id}`, { ...studentFields(data), firstName, lastName, email, isActive }));
  },

  /**
   * Deactivate student (soft delete)
   */
  async deactivateStudent(id: string): Promise<void> {
    return apiService.delete<void>(`/students/${id}`);
  },

  /**
   * Reactivate student
   */
  async activateStudent(id: string): Promise<Student> {
    const resp = await apiService.put<Student>(`/students/${id}/activate`, {});
    return normalizeStudent(resp as any);
  },

  async updateStatus(id: string, isActive: boolean): Promise<Student> {
    if (isActive) {
      const resp = await apiService.put<Student>(`/students/${id}/activate`, {});
      return normalizeStudent(resp as any);
    } else {
      await apiService.delete<void>(`/students/${id}`);
      // After deactivation, backend returns no content; construct minimal updated state
      const refreshed = await this.getStudentById(id).catch(() => ({ id, isActive: false } as any));
      return normalizeStudent({ ...refreshed, isActive: false } as any);
    }
  },

  getStudentDashboard(id: string): Promise<{
    student: any;
    classInfo: any;
    attendancePercentage?: number | null;
    minAttendancePercentage?: number;
    totalDays: number;
    presentDays: number;
    averageGrade?: number | null;
    pendingCount: number;
    upcomingExams: number;
    pendingAssignments: any[];
    recentSubmissions: any[];
  }> {
    return apiService.get(`/students/${id}/portal/dashboard`);
  },

  /**
   * Get student performance records
   */
  async getPerformanceRecords(id: string): Promise<any[]> {
    return apiService.get<any[]>(`/students/${id}/performance`);
  },

  /**
   * Get upcoming exams for a student (within next `days` days; default backend is 30 days)
   */
  /** The timetable of the student's class; without lessons while the class has none. */
  async getTimetable(id: string): Promise<{ year?: string; entries: any[] }> {
    const timetable = await apiService.get<any>(`/students/${id}/portal/timetable`).catch((e) => {
      if (e?.response?.status === 404) return null;
      throw e;
    });
    return { year: timetable?.academicYear, entries: timetable?.entries || [] };
  },

  async getUpcomingExams(id: string, days: number = 30, fromDate?: string): Promise<any[]> {
    const params: any = { days };
    if (fromDate) params.fromDate = fromDate;
    return apiService.get<any[]>(`/students/${id}/exams/upcoming`, params);
  },

  /**
   * Add performance record
   */
  async addPerformanceRecord(id: string, data: any): Promise<any> {
    return apiService.post<any>(`/students/${id}/performance`, data);
  },

  /**
   * List attachments provided by teacher for an assignment
   */
  async listAssignmentAttachments(assignmentId: string): Promise<string[]> {
    return apiService.get(`/assignments/${assignmentId}/attachments`);
  },

  /**
   * Download a teacher-provided attachment as Blob
   */
  async getAssignmentAttachmentBlob(assignmentId: string, filename: string): Promise<Blob> {
    return apiService.blob(`/assignments/${assignmentId}/attachments/${encodeURIComponent(filename)}`);
  },

  getAssignments: (studentId: string) => apiService.get<any[]>(`/students/${studentId}/assignments`),

  getSubmissions: (studentId: string) => apiService.get<any[]>(`/students/${studentId}/assignments/submissions`),

  /** Hands work in, or again while it is not marked yet, and then adds the files to it. */
  async submitAssignment(studentId: string, assignmentId: string, content: string, files: File[]): Promise<void> {
    const submission = await apiService.post<{ id: string }>(`/students/${studentId}/assignments/${assignmentId}/submit`, { content });
    for (const file of files) {
      await uploadFile(`/assignments/${assignmentId}/submissions/${submission.id}/attachments`, file);
    }
  },

  getSubmissionAttachmentBlob: (assignmentId: string, submissionId: string, filename: string) =>
    apiService.blob(`/assignments/${assignmentId}/submissions/${submissionId}/attachments/${encodeURIComponent(filename)}`),

  /** The record that belongs to the signed-in student. */
  getMe(): Promise<Student> {
    return this.getStudentByEmail(storedUser()?.email || '');
  },

  /**
   * Upload an attachment for a government ID for a student
   * type: 'aadhaar' | 'apaar' | 'birth-certificate'
   */
  async uploadGovtIdDocument(studentId: string, type: 'aadhaar' | 'apaar' | 'birth-certificate', file: File): Promise<{
    success: boolean;
    message: string;
    fileId?: string;
    url?: string;
  }> {
    return uploadFile(`/students/${studentId}/documents/${type}`, file);
  },

  /** Upload a student's profile photograph (admin/teacher) */
  async uploadStudentPhoto(studentId: string, file: File): Promise<{
    success: boolean;
    message: string;
    fileId?: string;
    url?: string;
  }> {
    return uploadFile(`/students/${studentId}/photo`, file);
  },
};
