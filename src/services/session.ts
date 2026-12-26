import { User } from '../types';

const ACTIVE_SCHOOL = 'activeSchoolId';
const LOGIN_SCHOOL = 'loginSchool';

export function storedUser(): User | null {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

/** The school a super admin is working on. Everyone else always works on their own. */
export function activeSchoolId(): string | null {
  return storedUser()?.roles?.includes('SUPER_ADMIN') ? localStorage.getItem(ACTIVE_SCHOOL) : null;
}

export function setActiveSchoolId(id: string | null) {
  if (id) localStorage.setItem(ACTIVE_SCHOOL, id);
  else localStorage.removeItem(ACTIVE_SCHOOL);
}

/** The school whose login page this browser shows: the one of its last login link or its last sign-in. */
export const loginSchool = (): string | null => localStorage.getItem(LOGIN_SCHOOL);

export function setLoginSchool(codeOrId: string | null) {
  if (codeOrId) localStorage.setItem(LOGIN_SCHOOL, codeOrId);
  else localStorage.removeItem(LOGIN_SCHOOL);
}
