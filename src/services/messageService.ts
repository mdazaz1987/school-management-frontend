import apiService from './api';

export interface Conversation {
  studentId: string;
  studentName: string;
  className?: string;
  teacherUserId: string;
  teacherName: string;
  asTeacher: boolean;
  asStudent: boolean;
  /** Who of the family has a login. */
  studentReads: boolean;
  parentsRead: boolean;
  /** Parent and student use the same login. */
  oneLogin: boolean;
  canWrite: boolean;
  lastText?: string | null;
  lastAt?: string | null;
  unread: number;
}

export interface ChatMessage {
  id: string;
  fromName: string;
  fromTeacher: boolean;
  fromStudent: boolean;
  /** Otherwise only the parents and the teacher read it. */
  forStudent: boolean;
  text: string;
  at: string;
  readAt?: string | null;
  studentReadAt?: string | null;
}

type Between = Pick<Conversation, 'studentId' | 'teacherUserId'>;

export const conversationKey = (c: Between) => `${c.studentId}:${c.teacherUserId}`;

export const messageService = {
  conversations: () => apiService.get<Conversation[]>('/messages/conversations'),
  /** Also marks what the other side wrote as read. */
  read: ({ studentId, teacherUserId }: Between) => apiService.get<ChatMessage[]>('/messages', { studentId, teacherUserId }),
  send: ({ studentId, teacherUserId }: Between, text: string, forStudent = false) =>
    apiService.post<ChatMessage>('/messages', { studentId, teacherUserId, text, forStudent }),
};
