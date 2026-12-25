import apiService from './api';
import { Classroom } from '../types';

export const classroomService = {
  list: (schoolId: string) => apiService.get<Classroom[]>('/classrooms', { schoolId }),
};
