import apiService, { resolveUrl } from './api';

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
  /** The browser saves the file itself: loading it into the page first fails when the computer's disk is nearly full. */
  download: async (name: string) => {
    const { url } = await apiService.post<{ url: string }>(`/admin/backups/${name}/download-link`);
    const link = document.createElement('a');
    link.href = resolveUrl(url);
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
  restore: (name: string, password: string) =>
    apiService.post<{ message: string }>(`/admin/backups/${name}/restore`, { password }),
};
