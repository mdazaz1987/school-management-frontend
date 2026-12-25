import apiService from './api';
import { saveBlob } from '../utils/format';

export interface Backup {
  name: string;
  kind: 'AUTO' | 'MANUAL' | 'BEFORE_RESTORE';
  createdAt: string;
  size: number;
  /** Empty when the file cannot be read. */
  records?: number | null;
  files?: number | null;
}

export interface BackupStatus {
  backups: Backup[];
  needsAttention: boolean;
  lastError?: string | null;
  lastDownload?: string | null;
  keepDays: number;
  keepMonths: number;
}

export const backupService = {
  status: () => apiService.get<BackupStatus>('/admin/backups'),
  create: () => apiService.post<Backup>('/admin/backups'),
  download: async (name: string) => saveBlob(await apiService.blob(`/admin/backups/${name}`), name),
  restore: (name: string, password: string) =>
    apiService.post<{ message: string }>(`/admin/backups/${name}/restore`, { password }),
};
