import apiService from './api';
import { uploadFile } from './uploads';
import { PublicSchool, School, SchoolLevel } from '../types';

export interface EmailConfig {
  smtpHost?: string;
  smtpPort?: number;
  smtpUsername?: string;
  /** Never sent back by the server. Empty keeps the saved one. */
  smtpPassword?: string;
  fromEmail?: string;
  fromName?: string;
  enableSSL?: boolean;
  enableTLS?: boolean;
}

/** A school found by its name, with the end of the address of its login page. */
export interface FoundSchool {
  page: string;
  name: string;
  city?: string;
}

export const schoolService = {
  list: () => apiService.get<School[]>('/admin/schools'),
  create: (data: Partial<School>, level: SchoolLevel) => apiService.post<School>(`/admin/schools?level=${level}`, data),
  update: (id: string, data: Partial<School>) => apiService.put<School>(`/admin/schools/${id}`, data),
  remove: (id: string) => apiService.delete<void>(`/admin/schools/${id}`),

  /** What everyone in the school may see, with the rules filled in. Without a sign-in: name and logo, by id or login code. */
  getPublicBasic: (id: string) => apiService.get<PublicSchool>(`/schools/${encodeURIComponent(id)}/public`),

  /** Without a sign-in: a few schools whose name matches. */
  search: (name: string) => apiService.get<{ schools: FoundSchool[]; more: boolean }>('/schools/search', { name }),

  getById: (id: string) => apiService.get<School>(`/admin/schools/${id}/configuration`),
  /** Leaves out: unchanged. */
  updateConfiguration: (id: string, data: Partial<School>) =>
    apiService.put<School>(`/admin/schools/${id}/configuration`, data),
  uploadLogo: (id: string, file: File) => uploadFile<{ url: string }>(`/admin/schools/${id}/logo`, file),
  uploadPrincipalSignature: (id: string, file: File) =>
    uploadFile<{ url: string }>(`/admin/schools/${id}/principal-signature`, file),

  getEmailConfig: (id: string) => apiService.get<EmailConfig>(`/admin/schools/${id}/email-config`),
  updateEmailConfig: (id: string, data: EmailConfig) => apiService.put<any>(`/admin/schools/${id}/email-config`, data),
  testEmail: (id: string, data: EmailConfig & { testEmail: string }) =>
    apiService.post<any>(`/admin/schools/${id}/test-email`, data),
};
