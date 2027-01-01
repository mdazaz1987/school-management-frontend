import { SchoolRules } from '../types';
import { getPhoneTabs, getSidebar, isGroup, SidebarEntry } from './sidebarConfig';

const paths = (entries: SidebarEntry[]) => entries.flatMap((e) => (isGroup(e) ? e.items : [e])).map((i) => i.path);
const rules = (off: string[], messages = true) => ({ disabledFeatures: off, parentMessagesEnabled: messages } as unknown as SchoolRules);

test('the menu is short and names every page once', () => {
  (['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] as const).forEach((role) => {
    const menu = getSidebar([role]);
    expect(menu.length).toBeLessThanOrEqual(11);
    expect(new Set(paths(menu)).size).toBe(paths(menu).length);
  });
});

test('what the school has switched off is not in the menu', () => {
  const off = ['diary', 'meetings', 'requests', 'health', 'gallery', 'onlineLearning', 'payroll'];
  (['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] as const).forEach((role) => {
    const left = paths(getSidebar([role], rules(off, false))).join(' ');
    expect(left).not.toMatch(/diary|meetings|requests|gate-passes|health|gallery|quiz|study-materials|messages|payroll|salary/);
    expect(left).toMatch(/attendance/);
  });
});

test('teachers, parents and students find their messages', () => {
  (['TEACHER', 'PARENT', 'STUDENT'] as const).forEach((role) => expect(paths(getSidebar([role]))).toContain('/messages'));
});

test('a parent has everything a student has', () => {
  const parent = paths(getSidebar(['PARENT']));
  ['diary', 'assignments', 'study-materials', 'quizzes', 'attendance', 'timetable', 'fees', 'documents', 'requests', 'health']
    .forEach((page) => expect(parent).toContain(`/parent/${page}`));
});

test('the one login of parent and student has the whole menu of a parent, about one student', () => {
  const family = getSidebar(['PARENT', 'FAMILY']);
  expect(paths(family)).toEqual(paths(getSidebar(['PARENT'])));
  expect(family.find((e) => !isGroup(e) && e.path === '/parent/children')?.label).toBe('My details');
});

test('a group with one page left becomes that page', () => {
  const menu = getSidebar(['ADMIN'], rules(['requests']));
  expect(menu.some((e) => !isGroup(e) && e.path === '/admin/approvals')).toBe(true);
});

test('an accountant sees the fees and nothing else of the school', () => {
  expect(paths(getSidebar(['ACCOUNTANT']))).toEqual(['/dashboard', '/fees', '/notifications', '/holidays']);
});

test('a receptionist sees the students and nothing else of the school', () => {
  expect(paths(getSidebar(['RECEPTIONIST']))).toEqual(['/dashboard', '/students', '/notifications', '/holidays']);
  expect(paths(getSidebar(['ACCOUNTANT', 'RECEPTIONIST']))).toEqual(['/dashboard', '/fees', '/students', '/notifications', '/holidays']);
});

test('HR sees the teachers, their leave and their salaries, and nothing of the students', () => {
  expect(paths(getSidebar(['HR']))).toEqual(['/dashboard', '/teachers', '/staff/leave', '/payroll', '/notifications', '/holidays']);
  expect(paths(getSidebar(['HR'], rules(['payroll'])))).not.toContain('/payroll');
});

test('the principal sees the leave of teachers but not their salaries', () => {
  const menu = paths(getSidebar(['TEACHER', 'PRINCIPAL']));
  expect(menu).toContain('/staff/leave');
  expect(menu).not.toContain('/payroll');
});

test('an admin has the work of the accountant, the receptionist and HR in the menu', () => {
  expect(paths(getSidebar(['ADMIN']))).toEqual(expect.arrayContaining(['/fees', '/students', '/staff/leave', '/payroll']));
});

test('the principal keeps the menu of a teacher and also gets the whole school, but no accounts or settings', () => {
  const menu = paths(getSidebar(['TEACHER', 'PRINCIPAL']));
  expect(menu).toEqual(expect.arrayContaining([...paths(getSidebar(['TEACHER'])), '/students', '/teachers', '/fees', '/admin/reports']));
  expect(menu.join(' ')).not.toMatch(/admin\/users|settings/);
  expect(new Set(menu).size).toBe(menu.length);
});

test('hostel and transport are in the menu only of a school that switched them on', () => {
  expect(paths(getSidebar(['ADMIN'])).join(' ')).not.toMatch(/hostels|transport/);
  const on = { ...rules([]), hostelEnabled: true, transportEnabled: true } as SchoolRules;
  expect(paths(getSidebar(['ADMIN'], on))).toEqual(expect.arrayContaining(['/hostels', '/transport']));
  expect(paths(getSidebar(['TEACHER', 'PRINCIPAL'], on))).toEqual(expect.arrayContaining(['/hostels', '/transport']));
  expect(paths(getSidebar(['TEACHER'], on)).join(' ')).not.toMatch(/hostels|transport/);
});

test('the bar on a phone has at most four pages, all of them also in the menu', () => {
  (['ADMIN', 'TEACHER', 'STUDENT', 'PARENT', 'ACCOUNTANT', 'RECEPTIONIST', 'HR'] as const).forEach((role) => {
    const tabs = getPhoneTabs([role]).map((i) => i.path);
    expect(tabs.length).toBeGreaterThan(1);
    expect(tabs.length).toBeLessThanOrEqual(4);
    expect(paths(getSidebar([role]))).toEqual(expect.arrayContaining(tabs));
  });
});

test('another page takes the place of one the school has switched off', () => {
  const tabs = getPhoneTabs(['PARENT'], rules([], false)).map((i) => i.path);
  expect(tabs).not.toContain('/messages');
  expect(tabs).toHaveLength(4);
});
