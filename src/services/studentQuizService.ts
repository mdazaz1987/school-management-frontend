import apiService from './api';

export interface QuizListItem {
  id: string;
  title: string;
  type: 'QUIZ' | 'EXAM';
  subject?: string;
  dueDate?: string;
  attempts: number;
  maxAttempts?: number | null;
  closed: boolean;
  alreadySubmitted: boolean;
  optional: boolean;
}

export interface QuizAttempt {
  submissionId: string;
  attemptNo: number;
  expiresAtEpochMs?: number;
  quiz: any;
}

export interface QuizResult {
  attemptNo: number;
  score: number;
  totalPoints: number;
  passed?: boolean;
  submittedAt?: string;
}

export interface QuizStats {
  resultsPending?: boolean;
  totalPoints: number;
  participants: number;
  myBest: number;
  rank: number;
  myPercentage?: number;
  topPercentage?: number;
  avgPercentage?: number;
}

const base = (studentId: string) => `/students/${studentId}/quizzes`;

export const studentQuizService = {
  list: (studentId: string) => apiService.get<QuizListItem[]>(base(studentId)),
  start: (studentId: string, quizId: string) => apiService.post<QuizAttempt>(`${base(studentId)}/${quizId}/start`, {}),
  submit: (studentId: string, quizId: string, submissionId: string, answers: { questionId: string; selected: number[] }[]) =>
    apiService.post<{ resultsPending?: boolean; score?: number; totalPoints?: number; passed?: boolean }>(
      `${base(studentId)}/${quizId}/submit/${submissionId}`, { answers }),
  getResults: (studentId: string, quizId: string) => apiService.get<QuizResult[]>(`${base(studentId)}/${quizId}/results`),
  getStats: (studentId: string, quizId: string) => apiService.get<QuizStats>(`${base(studentId)}/${quizId}/stats`),
};
