import { SchoolRules } from '../types';

export type Feature = 'diary' | 'messages' | 'meetings' | 'requests' | 'health' | 'gallery' | 'onlineLearning' | 'hostel' | 'transport' | 'payroll';

/** The parts of the app a school may switch on or off in Settings; the keys are those of the server. */
export const FEATURES: { key: Feature; label: string; hint: string }[] = [
  { key: 'hostel', label: 'Hostel', hint: 'Rooms, rules and fees; chosen when a student is admitted.' },
  { key: 'transport', label: 'Transport', hint: 'Charges by distance; chosen when a student is admitted.' },
  { key: 'diary', label: 'Class diary', hint: 'What was taught each day and the homework.' },
  { key: 'messages', label: 'Messages with teachers', hint: 'Between teachers, students and parents. The office cannot read them.' },
  { key: 'meetings', label: 'Parent-teacher meetings', hint: 'Parents choose a time with each teacher.' },
  { key: 'requests', label: 'Gate passes and certificates', hint: 'Parents and students ask for them, the office decides.' },
  { key: 'onlineLearning', label: 'Quizzes and study material', hint: 'Teachers put them in the app for their classes.' },
  { key: 'health', label: 'Health details', hint: 'Allergies, medicines and the doctor of a student.' },
  { key: 'gallery', label: 'Photo gallery', hint: 'Photos of school events.' },
  { key: 'payroll', label: 'Salaries of teachers', hint: 'Monthly salaries, deductions for leave without pay, and payslips.' },
];

const PAGES: [RegExp, Feature][] = [
  [/^\/((student|parent)\/)?diary(\/|$)/, 'diary'],
  [/^\/messages(\/|$)/, 'messages'],
  [/^\/((teacher|parent)\/)?meetings(\/|$)/, 'meetings'],
  [/^\/((student|parent)\/)?requests(\/|$)|^\/teacher\/gate-passes(\/|$)/, 'requests'],
  [/^\/((student|parent)\/(quizzes|study-materials)|teacher\/(quiz-test|study-materials))(\/|$)/, 'onlineLearning'],
  [/^\/(student|parent)\/health(\/|$)/, 'health'],
  [/^\/(admin\/)?gallery(\/|$)/, 'gallery'],
  [/^\/(payroll|teacher\/salary)(\/|$)/, 'payroll'],
  [/^\/hostels(\/|$)/, 'hostel'],
  [/^\/transport(\/|$)/, 'transport'],
];

export const featureOf = (path: string): Feature | undefined => PAGES.find(([pattern]) => pattern.test(path))?.[1];

export function isOn(rules: SchoolRules | null, feature?: Feature): boolean {
  if (!feature) return true;
  // These two are off until the school switches them on
  if (feature === 'hostel') return !!rules?.hostelEnabled;
  if (feature === 'transport') return !!rules?.transportEnabled;
  if (!rules) return true;
  return feature === 'messages' ? rules.parentMessagesEnabled !== false : !rules.disabledFeatures?.includes(feature);
}

/** Whether the school uses the page with this address. */
export const pageIsOn = (rules: SchoolRules | null, path: string) => isOn(rules, featureOf(path));
