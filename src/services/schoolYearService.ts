import apiService from './api';

/** What happens to a student in the new year. */
export type Outcome = 'UP' | 'STAYS' | 'LEAVES';

export type RollOrder = 'NAME' | 'MARKS' | 'KEEP';

export interface Place {
  className: string;
  section: string;
}

export interface PlannedClass extends Place {
  label: string;
  /** It was made already; `students` are those who are in it already. */
  exists: boolean;
  capacity?: number | null;
  students: number;
  fee?: number | null;
  monthly: boolean;
  /** The fee is set per term; the app cannot turn that into a fee for the year. */
  feePerTerm?: number | null;
}

export interface PlannedStudent {
  studentId: string;
  name: string;
  admissionNumber?: string;
  rollNumber?: string;
  oldClass: string;
  percentage?: number | null;
  /** Empty without published marks. */
  passed?: boolean | null;
  admittedForNewYear: boolean;
  /** Open fees of the years before. */
  dues: number;
  outcome: Outcome;
  same: Place;
  /** Empty when the school has no class above. */
  next?: Place | null;
}

export interface YearPlan {
  fromYear?: string;
  toYear?: string;
  firstDay?: string;
  classNames: string[];
  classes: PlannedClass[];
  students: PlannedStudent[];
  passPercentage: number;
  unpublishedExams: number;
  withoutClass: number;
  feesDue?: string;
  facilities: boolean;
}

export interface YearRun {
  fromYear?: string;
  toYear?: string;
  state?: 'STARTED' | 'DONE' | 'UNDONE' | null;
  startedAt?: string;
  startedByName?: string;
  running: boolean;
  error?: string | null;
  up: number;
  stay: number;
  left: number;
  classesAdded: number;
  fees: number;
}

export interface YearStartRequest {
  toYear: string;
  students: ({ studentId: string; outcome: Outcome } & Partial<Place>)[];
  rollOrder: RollOrder;
  fees: (Place & { amount?: number; monthly: boolean })[];
  feesDue: string;
  facilityFees: boolean;
}

export const schoolYearService = {
  due: () => apiService.get<{ toYear?: string; firstDay?: string; due: boolean; unfinished: boolean }>('/school-year/due'),
  plan: () => apiService.get<YearPlan>('/school-year/plan'),
  last: () => apiService.get<YearRun>('/school-year/last'),
  start: (request: YearStartRequest) => apiService.post<YearRun>('/school-year/start', request),
  goOn: () => apiService.post<YearRun>('/school-year/continue'),
  undo: () => apiService.post<YearRun>('/school-year/undo'),
};
