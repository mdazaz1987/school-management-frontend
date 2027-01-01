import { SchoolRules, UserRole } from '../types';
import { pageIsOn } from '../utils/features';

export type SidebarItem = { path: string; label: string; icon: string };
export type SidebarGroup = { label: string; icon: string; items: SidebarItem[] };
export type SidebarEntry = SidebarItem | SidebarGroup;

export const isGroup = (entry: SidebarEntry): entry is SidebarGroup => 'items' in entry;

/** Which menu a person sees when they have several roles: the one with the most rights. */
export function mainRole(roles: UserRole[] = []): 'ADMIN' | 'TEACHER' | 'ACCOUNTANT' | 'RECEPTIONIST' | 'HR' | 'STUDENT' | 'PARENT' | null {
  if (roles.some((r) => r === 'SUPER_ADMIN' || r === 'SCHOOL_ADMIN' || r === 'ADMIN')) return 'ADMIN';
  if (roles.includes('TEACHER')) return 'TEACHER';
  if (roles.includes('ACCOUNTANT')) return 'ACCOUNTANT';
  if (roles.includes('RECEPTIONIST')) return 'RECEPTIONIST';
  if (roles.includes('HR')) return 'HR';
  if (roles.includes('STUDENT')) return 'STUDENT';
  if (roles.includes('PARENT')) return 'PARENT';
  return null;
}

const dashboard: SidebarItem = { path: '/dashboard', label: 'nav.dashboard', icon: 'bi-speedometer2' };
const notifications: SidebarItem = { path: '/notifications', label: 'nav.notifications', icon: 'bi-bell' };
const holidays: SidebarItem = { path: '/holidays', label: 'nav.holidays', icon: 'bi-calendar-event' };
const gallery: SidebarItem = { path: '/gallery', label: 'nav.photo_gallery', icon: 'bi-images' };

const staffLeave: SidebarItem = { path: '/staff/leave', label: 'Leave of teachers', icon: 'bi-calendar2-x' };
const salaries: SidebarItem = { path: '/payroll', label: 'Salaries', icon: 'bi-wallet2' };

const admin: SidebarEntry[] = [
  dashboard,
  { label: 'People', icon: 'bi-people', items: [
    { path: '/students', label: 'nav.students', icon: 'bi-people' },
    { path: '/teachers', label: 'nav.teachers', icon: 'bi-person-badge' },
    staffLeave,
    salaries,
    { path: '/hostels', label: 'Hostel', icon: 'bi-house-door' },
    { path: '/transport', label: 'Transport', icon: 'bi-bus-front' },
    { path: '/admin/users', label: 'User Accounts', icon: 'bi-person-gear' },
  ] },
  { label: 'Classes and lessons', icon: 'bi-door-open', items: [
    { path: '/classes', label: 'nav.classes', icon: 'bi-door-open' },
    { path: '/subjects', label: 'nav.subjects', icon: 'bi-book' },
    { path: '/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
    { path: '/diary', label: 'Class diary', icon: 'bi-journal-text' },
    { path: '/school-year', label: 'New school year', icon: 'bi-mortarboard' },
  ] },
  { path: '/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
  { path: '/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
  { label: 'Exams and documents', icon: 'bi-clipboard-check', items: [
    { path: '/exams', label: 'nav.exams', icon: 'bi-clipboard-check' },
    { path: '/documents', label: 'Documents', icon: 'bi-printer' },
  ] },
  { label: 'Approvals and requests', icon: 'bi-check2-square', items: [
    { path: '/admin/approvals', label: 'nav.approvals', icon: 'bi-check2-square' },
    { path: '/requests', label: 'Requests', icon: 'bi-inbox' },
  ] },
  { label: 'Notices and events', icon: 'bi-megaphone', items: [
    notifications,
    { path: '/admin/calendar', label: 'nav.admin_calendar', icon: 'bi-calendar-event' },
    { path: '/meetings', label: 'Parent-teacher meetings', icon: 'bi-calendar-heart' },
    gallery,
  ] },
  { path: '/admin/reports', label: 'nav.admin_reports', icon: 'bi-file-earmark-bar-graph' },
  { path: '/settings', label: 'nav.settings', icon: 'bi-gear' },
];

const teacher: SidebarEntry[] = [
  dashboard,
  { path: '/teacher/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
  { label: 'nav.my_classes', icon: 'bi-door-open', items: [
    { path: '/teacher/my-classes', label: 'nav.my_classes', icon: 'bi-door-open' },
    { path: '/teacher/students', label: 'nav.teacher_students', icon: 'bi-people' },
    { path: '/teacher/timetable', label: 'nav.my_timetable', icon: 'bi-calendar3' },
  ] },
  { label: 'Teaching', icon: 'bi-journal-text', items: [
    { path: '/diary', label: 'Class diary', icon: 'bi-journal-text' },
    { path: '/teacher/assignments', label: 'nav.assignments', icon: 'bi-file-text' },
    { path: '/teacher/grading', label: 'nav.grading', icon: 'bi-star' },
    { path: '/teacher/quiz-test', label: 'nav.quiz_test', icon: 'bi-clipboard-check' },
    { path: '/teacher/study-materials', label: 'nav.study_materials', icon: 'bi-book' },
  ] },
  { label: 'Exams and documents', icon: 'bi-clipboard-check', items: [
    { path: '/exams', label: 'Exams & Marks', icon: 'bi-journal-check' },
    { path: '/documents', label: 'Documents', icon: 'bi-printer' },
  ] },
  { label: 'Parents and approvals', icon: 'bi-check2-square', items: [
    { path: '/teacher/approvals', label: 'nav.approvals', icon: 'bi-check2-square' },
    { path: '/messages', label: 'Messages', icon: 'bi-chat-dots' },
    { path: '/teacher/meetings', label: 'Parent-teacher meetings', icon: 'bi-calendar-heart' },
    { path: '/teacher/gate-passes', label: 'Gate passes', icon: 'bi-box-arrow-right' },
  ] },
  { path: '/teacher/salary', label: 'My salary', icon: 'bi-wallet2' },
  { label: 'Notices and events', icon: 'bi-megaphone', items: [notifications, holidays, gallery] },
];

/** A principal is a teacher who also sees the whole school. The exams of all classes are under Exams and documents. */
const principal: SidebarGroup = { label: 'Whole school', icon: 'bi-building', items: [
  { path: '/students', label: 'nav.students', icon: 'bi-people' },
  { path: '/teachers', label: 'nav.teachers', icon: 'bi-person-badge' },
  staffLeave,
  { path: '/classes', label: 'nav.classes', icon: 'bi-door-open' },
  { path: '/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
  { path: '/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
  { path: '/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
  { path: '/hostels', label: 'Hostel', icon: 'bi-house-door' },
  { path: '/transport', label: 'Transport', icon: 'bi-bus-front' },
  { path: '/admin/reports', label: 'nav.admin_reports', icon: 'bi-file-earmark-bar-graph' },
] };

/** The accountant, the receptionist and HR: only their own work. One person may do several of these. */
const deskWork = (roles: UserRole[]): SidebarEntry[] => [
  dashboard,
  ...(roles.includes('ACCOUNTANT') ? [{ path: '/fees', label: 'nav.fees', icon: 'bi-cash-coin' }] : []),
  ...(roles.includes('RECEPTIONIST') ? [{ path: '/students', label: 'nav.students', icon: 'bi-people' }] : []),
  ...(roles.includes('HR') ? [{ path: '/teachers', label: 'nav.teachers', icon: 'bi-person-badge' }, staffLeave, salaries] : []),
  notifications,
  holidays,
];

const student: SidebarEntry[] = [
  dashboard,
  { path: '/messages', label: 'Messages', icon: 'bi-chat-dots' },
  { label: 'Learning', icon: 'bi-book', items: [
    { path: '/student/diary', label: 'Class diary', icon: 'bi-journal-text' },
    { path: '/student/assignments', label: 'nav.assignments', icon: 'bi-file-text' },
    { path: '/student/study-materials', label: 'nav.study_materials', icon: 'bi-book' },
    { path: '/student/quizzes', label: 'nav.quizzes_tests', icon: 'bi-clipboard-check' },
  ] },
  { path: '/student/exams', label: 'nav.exams_results', icon: 'bi-journal-check' },
  { path: '/student/attendance', label: 'nav.my_attendance', icon: 'bi-calendar-check' },
  { path: '/student/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
  { path: '/student/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
  { label: 'School office', icon: 'bi-inbox', items: [
    { path: '/student/documents', label: 'Documents', icon: 'bi-printer' },
    { path: '/student/requests', label: 'Requests', icon: 'bi-inbox' },
    { path: '/student/health', label: 'Health', icon: 'bi-heart-pulse' },
  ] },
  { label: 'Notices and events', icon: 'bi-megaphone', items: [notifications, holidays, gallery] },
];

const parent: SidebarEntry[] = [
  dashboard,
  { path: '/parent/children', label: 'nav.my_children', icon: 'bi-people' },
  { label: 'Learning', icon: 'bi-book', items: [
    { path: '/parent/diary', label: 'Class diary', icon: 'bi-journal-text' },
    { path: '/parent/assignments', label: 'nav.assignments', icon: 'bi-file-text' },
    { path: '/parent/study-materials', label: 'nav.study_materials', icon: 'bi-book' },
    { path: '/parent/quizzes', label: 'nav.quizzes_tests', icon: 'bi-clipboard-check' },
    { path: '/parent/performance', label: 'nav.performance', icon: 'bi-star' },
    { path: '/parent/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
  ] },
  { label: 'Attendance and leave', icon: 'bi-calendar-check', items: [
    { path: '/parent/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
    { path: '/parent/leave', label: 'Leave', icon: 'bi-calendar-x' },
  ] },
  { path: '/parent/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
  { label: 'Teachers and office', icon: 'bi-chat-dots', items: [
    { path: '/messages', label: 'Messages', icon: 'bi-chat-dots' },
    { path: '/parent/meetings', label: 'Parent-teacher meetings', icon: 'bi-calendar-heart' },
    { path: '/parent/requests', label: 'Requests', icon: 'bi-inbox' },
    { path: '/parent/documents', label: 'Documents', icon: 'bi-printer' },
    { path: '/parent/health', label: 'Health', icon: 'bi-heart-pulse' },
  ] },
  { label: 'Notices and events', icon: 'bi-megaphone', items: [notifications, holidays, gallery] },
];

const children: SidebarItem = { path: '/parent/dashboard', label: 'nav.my_children', icon: 'bi-people' };

function menuOf(roles: UserRole[]): SidebarEntry[] {
  switch (mainRole(roles)) {
    case 'ADMIN':
      return roles.includes('SUPER_ADMIN') ? [...admin, { path: '/admin/schools', label: 'Schools', icon: 'bi-buildings' }] : admin;
    case 'TEACHER':
      return [
        dashboard,
        ...(roles.includes('PRINCIPAL') ? [principal] : []),
        ...teacher.slice(1),
        ...(roles.includes('PARENT') ? [children] : []),
      ];
    case 'ACCOUNTANT':
    case 'RECEPTIONIST':
    case 'HR':
      return roles.includes('PARENT') ? [...deskWork(roles), children] : deskWork(roles);
    case 'STUDENT':
      return student;
    case 'PARENT':
      // The login of one student has no list of children
      return roles.includes('FAMILY') ? parent.map((e) => (isGroup(e) || e.path !== '/parent/children' ? e : { ...e, label: 'My details', icon: 'bi-person-vcard' })) : parent;
    default:
      return [];
  }
}

/**
 * Menu for a person: that of their main role, plus what their other roles give them, without the parts
 * the school has switched off. A group with one page left becomes that page.
 */
export function getSidebar(roles: UserRole[] = [], rules: SchoolRules | null = null): SidebarEntry[] {
  return menuOf(roles).flatMap((entry): SidebarEntry[] => {
    if (!isGroup(entry)) return pageIsOn(rules, entry.path) ? [entry] : [];
    const items = entry.items.filter((i) => pageIsOn(rules, i.path));
    return items.length > 1 ? [{ ...entry, items }] : items;
  });
}

/** The pages of the bar at the bottom of a phone, for each kind of work: what is opened most often, in order. */
const PHONE_TABS: Record<string, SidebarItem[]> = {
  ADMIN: [
    { path: '/students', label: 'nav.students', icon: 'bi-people' },
    { path: '/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
    { path: '/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
  ],
  TEACHER: [
    { path: '/teacher/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
    { path: '/exams', label: 'Marks', icon: 'bi-journal-check' },
    { path: '/diary', label: 'Diary', icon: 'bi-journal-text' },
    { path: '/teacher/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
  ],
  STUDENT: [
    { path: '/student/assignments', label: 'Homework', icon: 'bi-file-text' },
    { path: '/student/exams', label: 'Results', icon: 'bi-journal-check' },
    { path: '/student/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
  ],
  PARENT: [
    { path: '/parent/assignments', label: 'Homework', icon: 'bi-file-text' },
    { path: '/parent/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
    { path: '/parent/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
    { path: '/messages', label: 'Messages', icon: 'bi-chat-dots' },
  ],
};

/** Names that fit under a picture of the bar. */
const SHORT: Record<string, string> = { '/staff/leave': 'Leave', '/holidays': 'Calendar', '/notifications': 'Notices' };

/** At most four pages for the bar on a phone; everything else is in the menu behind "More". */
export function getPhoneTabs(roles: UserRole[] = [], rules: SchoolRules | null = null): SidebarItem[] {
  const own = PHONE_TABS[mainRole(roles) || ''];
  const all = [{ ...dashboard, label: 'Home', icon: 'bi-house-door' }, ...(own || deskWork(roles).slice(1).filter((e): e is SidebarItem => !isGroup(e))
    .map((e) => ({ ...e, label: SHORT[e.path] || e.label })))];
  return all.filter((i) => pageIsOn(rules, i.path)).slice(0, 4);
}
