import { PlannedClass, PlannedStudent } from '../services/schoolYearService';
import { classRows, placeOptions, proposed } from './schoolYear';

const planned = (className: string, section: string, capacity?: number): PlannedClass =>
  ({ className, section, label: `${className}-${section}`, exists: false, capacity, students: 0, monthly: false });
const student = (studentId: string, more: Partial<PlannedStudent> = {}): PlannedStudent => ({
  studentId, name: studentId, oldClass: '1-A', admittedForNewYear: false, dues: 0, outcome: 'UP',
  same: { className: '1', section: 'A' }, next: { className: '2', section: 'A' }, ...more,
});

test('every class is offered with one more section, and the missing ones too', () => {
  const options = placeOptions([planned('1', 'A'), planned('1', 'B'), planned('2', 'Rose')], ['1', '2', '3']);
  expect(options.map((o) => o.label + (o.fresh ? '*' : ''))).toEqual(['1-A', '1-B', '1-C*', '2-Rose', '2-A*', '3-A*']);
});

test('the proposed place follows what happens to the student', () => {
  expect(proposed(student('a')).to).toEqual({ className: '2', section: 'A' });
  expect(proposed(student('a'), 'STAYS').to).toEqual({ className: '1', section: 'A' });
  expect(proposed(student('a'), 'LEAVES').to).toBeNull();
});

test('counts the students of each class, with new sections and full classes', () => {
  const classes = [planned('1', 'A'), planned('2', 'A', 1)];
  const students = [student('a'), student('b'), student('c')];
  const choices = { a: proposed(students[0]), b: proposed(students[1]), c: { outcome: 'UP' as const, to: { className: '2', section: 'B' } } };
  const rows = classRows(classes, students, choices, placeOptions(classes, ['1', '2']));
  expect(rows.map((r) => [r.label, r.coming, r.full])).toEqual([['1-A', 0, false], ['2-A', 2, true], ['2-B', 1, false]]);
});
