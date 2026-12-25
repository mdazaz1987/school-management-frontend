import apiService from './api';

export interface ReportCard {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber?: string;
  className?: string;
  classTeacher?: string;
  dateOfBirth?: string;
  fatherName?: string;
  motherName?: string;
  profilePicture?: string;
  academicYear: string;
  /** The years there is something to show for, the newest first. */
  years: string[];
  exams: {
    name: string;
    term?: string;
    marks: { subject?: string; marks?: number | null; maximum?: number | null; percentage?: number | null; grade?: string; absent: boolean; status?: string }[];
    total?: number | null;
    maximum?: number | null;
    percentage?: number | null;
    grade?: string;
  }[];
  total?: number | null;
  maximum?: number | null;
  percentage?: number | null;
  grade?: string;
  passed?: boolean | null;
  daysAttended: number;
  schoolDays: number;
  attendancePercentage?: number | null;
  remark?: string;
  mayRemark: boolean;
}

const year = (academicYear?: string) => ({ academicYear: academicYear || undefined });

export const reportCardService = {
  ofStudent: (studentId: string, academicYear?: string) => apiService.get<ReportCard>(`/report-cards/${studentId}`, year(academicYear)),
  ofClass: (classId: string, academicYear?: string) => apiService.get<ReportCard[]>(`/report-cards/class/${classId}`, year(academicYear)),
  saveRemark: (studentId: string, academicYear: string, remark: string) =>
    apiService.put<ReportCard>(`/report-cards/${studentId}/remark`, { academicYear, remark }),
};
