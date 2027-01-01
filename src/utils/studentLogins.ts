import { SchoolClass, SchoolRules } from '../types';

const key = (name: string) => name.trim().toLowerCase();

/** Whether the students of this class get a login of their own; the server decides by the same rule. */
export function studentsSignIn(rules: SchoolRules | null, schoolClass?: Pick<SchoolClass, 'className' | 'section'>): boolean {
  if (rules?.studentLogins === 'ALL') return true;
  if (rules?.studentLogins !== 'CLASSES' || !schoolClass) return false;
  const name = key(schoolClass.className || '');
  return (rules.studentLoginClasses || []).some((c) => key(c) === name || (!!schoolClass.section && `${key(c)}-${key(schoolClass.section)}` === name));
}
