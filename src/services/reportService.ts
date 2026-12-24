import apiService from './api';
import { saveBlob } from '../utils/format';

export type Report = 'class-stats' | 'teacher-stats' | 'finance-summary';
export interface ReportParams {
  classId?: string;
  teacherId?: string;
  from?: string;
  to?: string;
}

export const reportService = {
  get: (report: Report, params: ReportParams) => apiService.get<any>(`/admin/reports/${report}`, params),
  download: async (report: Report, params: ReportParams, format: 'csv' | 'xlsx') =>
    saveBlob(await apiService.blob(`/admin/reports/${report}`, { ...params, format }), `${report}.${format}`),
};
