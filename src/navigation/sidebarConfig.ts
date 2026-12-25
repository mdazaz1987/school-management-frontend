import { UserRole } from '../types';

export type SidebarItem = { path: string; label: string; icon: string };

/** Which menu a person sees when they have several roles: the one with the most rights. */
export function mainRole(roles: UserRole[] = []): 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT' | null {
  if (roles.some((r) => r === 'SUPER_ADMIN' || r === 'SCHOOL_ADMIN' || r === 'ADMIN')) return 'ADMIN';
  if (roles.includes('TEACHER')) return 'TEACHER';
  if (roles.includes('STUDENT')) return 'STUDENT';
  if (roles.includes('PARENT')) return 'PARENT';
  return null;
}

const admin: SidebarItem[] = [
  { path: '/dashboard', label: 'nav.dashboard', icon: 'bi-speedometer2' },
  { path: '/students', label: 'nav.students', icon: 'bi-people' },
  { path: '/teachers', label: 'nav.teachers', icon: 'bi-person-badge' },
  { path: '/classes', label: 'nav.classes', icon: 'bi-door-open' },
  { path: '/subjects', label: 'nav.subjects', icon: 'bi-book' },
  { path: '/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
  { path: '/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
  { path: '/exams', label: 'nav.exams', icon: 'bi-clipboard-check' },
  { path: '/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
  { path: '/diary', label: 'Class diary', icon: 'bi-journal-text' },
  { path: '/documents', label: 'Documents', icon: 'bi-printer' },
  { path: '/admin/approvals', label: 'nav.approvals', icon: 'bi-check2-square' },
  { path: '/requests', label: 'Requests', icon: 'bi-inbox' },
  { path: '/meetings', label: 'Parent-teacher meetings', icon: 'bi-calendar-heart' },
  { path: '/notifications', label: 'nav.notifications', icon: 'bi-bell' },
  { path: '/admin/calendar', label: 'nav.admin_calendar', icon: 'bi-calendar-event' },
  { path: '/admin/gallery', label: 'nav.manage_gallery', icon: 'bi-images' },
  { path: '/admin/reports', label: 'nav.admin_reports', icon: 'bi-file-earmark-bar-graph' },
  { path: '/admin/users', label: 'User Accounts', icon: 'bi-person-gear' },
  { path: '/settings', label: 'nav.settings', icon: 'bi-gear' },
];

const teacher: SidebarItem[] = [
  { path: '/dashboard', label: 'nav.dashboard', icon: 'bi-speedometer2' },
  { path: '/teacher/my-classes', label: 'nav.my_classes', icon: 'bi-door-open' },
  { path: '/teacher/students', label: 'nav.teacher_students', icon: 'bi-people' },
  { path: '/teacher/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
  { path: '/teacher/timetable', label: 'nav.my_timetable', icon: 'bi-calendar3' },
  { path: '/diary', label: 'Class diary', icon: 'bi-journal-text' },
  { path: '/teacher/assignments', label: 'nav.assignments', icon: 'bi-file-text' },
  { path: '/teacher/grading', label: 'nav.grading', icon: 'bi-star' },
  { path: '/teacher/quiz-test', label: 'nav.quiz_test', icon: 'bi-clipboard-check' },
  { path: '/teacher/study-materials', label: 'nav.study_materials', icon: 'bi-book' },
  { path: '/exams', label: 'Exams & Marks', icon: 'bi-journal-check' },
  { path: '/documents', label: 'Documents', icon: 'bi-printer' },
  { path: '/messages', label: 'Messages', icon: 'bi-chat-dots' },
  { path: '/teacher/meetings', label: 'Parent-teacher meetings', icon: 'bi-calendar-heart' },
  { path: '/teacher/gate-passes', label: 'Gate passes', icon: 'bi-box-arrow-right' },
  { path: '/teacher/approvals', label: 'nav.approvals', icon: 'bi-check2-square' },
  { path: '/notifications', label: 'nav.notifications', icon: 'bi-bell' },
  { path: '/holidays', label: 'nav.holidays', icon: 'bi-tree' },
  { path: '/gallery', label: 'nav.photo_gallery', icon: 'bi-images' },
];

const student: SidebarItem[] = [
  { path: '/dashboard', label: 'nav.dashboard', icon: 'bi-speedometer2' },
  { path: '/student/diary', label: 'Class diary', icon: 'bi-journal-text' },
  { path: '/student/assignments', label: 'nav.assignments', icon: 'bi-file-text' },
  { path: '/student/study-materials', label: 'nav.study_materials', icon: 'bi-book' },
  { path: '/student/quizzes', label: 'nav.quizzes_tests', icon: 'bi-clipboard-check' },
  { path: '/student/exams', label: 'nav.exams_results', icon: 'bi-journal-check' },
  { path: '/student/attendance', label: 'nav.my_attendance', icon: 'bi-calendar-check' },
  { path: '/student/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
  { path: '/student/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
  { path: '/student/documents', label: 'Documents', icon: 'bi-printer' },
  { path: '/student/requests', label: 'Requests', icon: 'bi-inbox' },
  { path: '/student/health', label: 'Health', icon: 'bi-heart-pulse' },
  { path: '/holidays', label: 'nav.holidays', icon: 'bi-tree' },
  { path: '/notifications', label: 'nav.notifications', icon: 'bi-bell' },
  { path: '/gallery', label: 'nav.photo_gallery', icon: 'bi-images' },
];

const parent: SidebarItem[] = [
  { path: '/dashboard', label: 'nav.dashboard', icon: 'bi-speedometer2' },
  { path: '/parent/children', label: 'nav.my_children', icon: 'bi-people' },
  { path: '/parent/diary', label: 'Class diary', icon: 'bi-journal-text' },
  { path: '/parent/attendance', label: 'nav.attendance', icon: 'bi-calendar-check' },
  { path: '/parent/performance', label: 'nav.performance', icon: 'bi-star' },
  { path: '/parent/timetable', label: 'nav.timetable', icon: 'bi-calendar3' },
  { path: '/parent/fees', label: 'nav.fees', icon: 'bi-cash-coin' },
  { path: '/parent/leave', label: 'Leave', icon: 'bi-calendar-x' },
  { path: '/messages', label: 'Messages', icon: 'bi-chat-dots' },
  { path: '/parent/meetings', label: 'Parent-teacher meetings', icon: 'bi-calendar-heart' },
  { path: '/parent/documents', label: 'Documents', icon: 'bi-printer' },
  { path: '/parent/requests', label: 'Requests', icon: 'bi-inbox' },
  { path: '/parent/health', label: 'Health', icon: 'bi-heart-pulse' },
  { path: '/notifications', label: 'nav.notifications', icon: 'bi-bell' },
  { path: '/holidays', label: 'nav.holidays', icon: 'bi-tree' },
  { path: '/gallery', label: 'nav.photo_gallery', icon: 'bi-images' },
];

/** Menu for a person: that of their main role, plus what their other roles give them. */
export function getSidebar(roles: UserRole[] = []): SidebarItem[] {
  switch (mainRole(roles)) {
    case 'ADMIN':
      return roles.includes('SUPER_ADMIN') ? [...admin, { path: '/admin/schools', label: 'Schools', icon: 'bi-buildings' }] : admin;
    case 'TEACHER':
      return roles.includes('PARENT') ? [...teacher, { path: '/parent/dashboard', label: 'nav.my_children', icon: 'bi-people' }] : teacher;
    case 'STUDENT':
      return student;
    case 'PARENT':
      return parent;
    default:
      return [];
  }
}
