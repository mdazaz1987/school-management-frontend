import apiService from './api';

export interface HealthRecord {
  allergies?: string;
  conditions?: string;
  medicines?: string;
  vaccinations?: string;
  heightCm?: number;
  weightKg?: number;
  /** Oldest first, kept by the server. */
  measurements?: { date: string; heightCm?: number; weightKg?: number }[];
  vision?: string;
  doctorName?: string;
  doctorPhone?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  notes?: string;
  updatedByName?: string;
  updatedAt?: string;
  editable: boolean;
}

export const healthService = {
  get: (studentId: string) => apiService.get<HealthRecord>(`/health/${studentId}`),
  save: (studentId: string, { editable, measurements, ...record }: HealthRecord) => apiService.put<HealthRecord>(`/health/${studentId}`, record),
};
