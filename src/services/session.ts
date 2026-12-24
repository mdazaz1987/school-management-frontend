import { User } from '../types';

const ACTIVE_SCHOOL = 'activeSchoolId';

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
