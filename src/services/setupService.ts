import apiService from './api';
import { SchoolBranding } from '../types';

export interface SetupStatus {
  needsSetup: boolean;
  productName: string;
  /** Only when the installation has exactly one school. */
  school?: { id: string; name: string; logo?: string; branding?: SchoolBranding };
}

export interface Installation {
  canClaimSuperAdmin: boolean;
  productName: string;
  frontendUrl?: string;
}

export const setupService = {
  status: () => apiService.get<SetupStatus>('/setup/status'),
  setup: (data: { schoolName: string; firstName: string; lastName: string; email: string; password: string; level: string; board: string }) =>
    apiService.post<{ message: string }>('/setup', data),
  installation: () => apiService.get<Installation>('/setup/installation'),
  updateInstallation: (data: { productName: string; frontendUrl: string }) =>
    apiService.put<Installation>('/setup/installation', data),
  claimSuperAdmin: (password: string) => apiService.post<{ message: string }>('/setup/claim-super-admin', { password }),
};
