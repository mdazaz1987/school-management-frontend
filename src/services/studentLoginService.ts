import apiService from './api';
import { Credential } from '../components/CredentialsModal';

export interface LoginPerson { id: string; name: string; className?: string }
export interface LoginOverview {
  /** Students with a login of their own though they share that of a parent. */
  toClose: number;
  /** The same, but no parent can sign in yet: these keep theirs. */
  noParent: LoginPerson[];
  /** Neither the student nor a parent can sign in. */
  nobody: LoginPerson[];
  /** Students who should have a login of their own and have none. */
  toOpen: number;
}
export type NewStudentLogin = Credential & { className?: string };

export const studentLoginService = {
  overview: () => apiService.get<LoginOverview>('/admin/student-logins'),
  close: () => apiService.post<LoginOverview>('/admin/student-logins/close', {}),
  /** Makes a few logins; ask again until `left` is 0. */
  open: () => apiService.post<{ logins: NewStudentLogin[]; left: number }>('/admin/student-logins/open', {}),
  openOne: (studentId: string) => apiService.post<NewStudentLogin>(`/admin/student-logins/${studentId}/open`, {}),
  closeOne: (studentId: string) => apiService.post(`/admin/student-logins/${studentId}/close`, {}),
};
