import { SchoolRules } from '../types';
import { studentsSignIn } from './studentLogins';

const rules = (studentLogins?: string, studentLoginClasses: string[] = []) => ({ studentLogins, studentLoginClasses } as unknown as SchoolRules);
const ten = { className: '10', section: 'A' };

test('students have a login of their own only where the school says so', () => {
  expect(studentsSignIn(null, ten)).toBe(false);
  expect(studentsSignIn(rules(), ten)).toBe(false);
  expect(studentsSignIn(rules('SHARED', ['10']), ten)).toBe(false);
  expect(studentsSignIn(rules('CLASSES', ['9']), ten)).toBe(false);
  expect(studentsSignIn(rules('CLASSES', ['9', '10']), ten)).toBe(true);
  expect(studentsSignIn(rules('CLASSES', ['10']), { className: '10-A', section: 'A' })).toBe(true);
  expect(studentsSignIn(rules('CLASSES', ['10']))).toBe(false);
  expect(studentsSignIn(rules('ALL'))).toBe(true);
});
