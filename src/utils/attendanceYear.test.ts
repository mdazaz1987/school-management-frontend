import { Leave } from '../services/leaveService';
import { dayKinds, daysBefore, daysOfMonth, nextSchoolDay, yearMonths } from './attendanceYear';

const rules = { holidays: ['2026-12-25'], weekendDays: ['SUNDAY'] };
const leave = (part: Partial<Leave>) => ({ startDate: '2026-12-28', endDate: '2026-12-29', status: 'TEACHER_APPROVED', ...part }) as Leave;

test('an academic year that starts in April runs to March', () => {
  const months = yearMonths(4, '2027-02-10');
  expect([months[0], months[8], months[11], months.length]).toEqual(['2026-04', '2026-12', '2027-03', 12]);
  expect(yearMonths(1, '2026-12-31')[0]).toBe('2026-01');
});

test('a month is laid out from Monday', () => {
  expect(daysOfMonth('2028-02')).toHaveLength(29);
  expect(daysBefore('2026-12')).toBe(1); // a Tuesday
  expect(daysBefore('2026-11')).toBe(6); // a Sunday
});

test('a mark counts more than a holiday, and approved leave shows before it is marked', () => {
  const kind = dayKinds([{ date: '2026-12-25', status: 'PRESENT' }, { date: '2026-12-28', status: 'LATE' }], rules, [leave({})]);
  expect(['2026-12-24', '2026-12-25', '2026-12-27', '2026-12-28', '2026-12-29'].map(kind)).toEqual(['NONE', 'PRESENT', 'OFF', 'LATE', 'EXCUSED']);
  expect(dayKinds([], rules)('2026-12-25')).toBe('HOLIDAY');
});

test('leave that is not approved, or of half a day, does not colour the day', () => {
  expect(dayKinds([], rules, [leave({ status: 'PARENT_APPROVED' })])('2026-12-28')).toBe('NONE');
  expect(dayKinds([], rules, [leave({ dayPart: 'MORNING', endDate: '2026-12-28' })])('2026-12-28')).toBe('NONE');
});

test('leave is asked for a day with school', () => {
  expect(nextSchoolDay('2026-12-27', rules)).toBe('2026-12-28');
  expect(nextSchoolDay('2026-12-24', rules)).toBe('2026-12-24');
});
