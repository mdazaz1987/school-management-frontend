import apiService from './api';

export interface Conversation {
  studentId: string;
  studentName: string;
  className?: string;
  teacherUserId: string;
  teacherName: string;
  asTeacher: boolean;
  canWrite: boolean;
  lastText?: string | null;
  lastAt?: string | null;
  unread: number;
}

export interface ChatMessage {
  id: string;
  fromName: string;
  fromTeacher: boolean;
  text: string;
  at: string;
  readAt?: string | null;
}

type Between = Pick<Conversation, 'studentId' | 'teacherUserId'>;

export const messageService = {
  conversations: () => apiService.get<Conversation[]>('/messages/conversations'),
  /** Also marks what the other side wrote as read. */
  read: ({ studentId, teacherUserId }: Between) => apiService.get<ChatMessage[]>('/messages', { studentId, teacherUserId }),
  send: ({ studentId, teacherUserId }: Between, text: string) => apiService.post<ChatMessage>('/messages', { studentId, teacherUserId, text }),
};
