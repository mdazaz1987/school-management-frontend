import { AdmissionPaper, Student } from '../types';
import { missingCopies, missingNumbers } from './admissionPapers';

const rules = (...admissionPapers: AdmissionPaper[]) => ({ admissionPapers });
const student = (part: Partial<Student>) => part as Student;

test('only compulsory copies are missing', () => {
  const r = rules({ name: 'Birth certificate', number: 'NO', copy: 'REQUIRED' }, { name: 'Caste certificate', number: 'NO', copy: 'OPTIONAL' });
  expect(missingCopies(r, [])).toEqual(['Birth certificate']);
  expect(missingCopies(r, ['birth certificate '])).toEqual([]);
});

test('papers of the previous school are needed only when there is one', () => {
  const r = rules({ name: 'Transfer certificate', number: 'REQUIRED', copy: 'REQUIRED' });
  expect(missingCopies(r, [], ' ')).toEqual([]);
  expect(missingCopies(r, [], 'Hill School')).toEqual(['Transfer certificate']);
  expect(missingNumbers(r, student({}), false)).toEqual([]);
});

test('numbers are found in their own field or in the list', () => {
  const need = (name: string): AdmissionPaper => ({ name, number: 'REQUIRED', copy: 'NO' });
  const r = rules(need('Aadhaar card'), need('APAAR ID card'), need('Ration card'));
  expect(missingNumbers(r, student({}), false)).toEqual(['Aadhaar card', 'APAAR ID card', 'Ration card']);
  expect(missingNumbers(r, student({ apaarId: 'A', idNumbers: [{ name: 'Ration card', number: '1' }] }), true)).toEqual([]);
});

test('a server without the list asks for nothing', () => {
  expect(missingCopies({} as any, [])).toEqual([]);
});
