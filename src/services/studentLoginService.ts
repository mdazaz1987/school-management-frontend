import apiService from './api';
import { Credential } from '../components/CredentialsModal';

export interface LoginPerson { id: string; name: string; className?: string }
export interface LoginOverview {
  /** Students who have never signed in and do not have their admission number as the password yet. */
  toStart: number;
  /** Logins of parents that are no longer needed: every child of theirs can sign in. */
  parentsToClose: number;
  /** Of these, those with a child whose login nobody has used yet. */
  neverUsed: number;
  /** Logins of parents that stay open, because a child of theirs cannot sign in yet. */
  parentsWaiting: number;
  /** Switched-off logins of parents that are needed again. */
  parentsToOpen: number;
  /** Students with separate logins, but without one for a parent. */
  noParent: LoginPerson[];
}
export type NewLogin = Credential & { className?: string };
export interface MadeLogins { logins: NewLogin[]; left: number }

export const studentLoginService = {
  overview: () => apiService.get<LoginOverview>('/admin/student-logins'),
  /** A few at a time; ask again until `left` is 0. */
  start: () => apiService.post<MadeLogins>('/admin/student-logins/start', {}),
  startOne: (studentId: string) => apiService.post<NewLogin>(`/admin/student-logins/${studentId}/start`, {}),
  closeParents: () => apiService.post<LoginOverview>('/admin/student-logins/parents/close', {}),
  openParents: () => apiService.post<LoginOverview>('/admin/student-logins/parents/open', {}),
  /** A few at a time, like `start`. */
  makeParents: () => apiService.post<MadeLogins>('/admin/student-logins/parents/make', {}),
};
