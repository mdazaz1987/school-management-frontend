import apiService from './api';
import { Facilities, Hostel } from '../types';

export interface FacilityPerson extends Facilities {
  studentId: string;
  name: string;
  className?: string;
}

/** What a student and the parents see of the hostel and the transport. */
export interface FacilityView extends Facilities {
  hostelName?: string;
  wardenName?: string;
  wardenPhone?: string;
  rules?: string;
}

/** `amount` is another fee for this year than the usual one; only the office may set it. */
export type FacilityChoice = Facilities & { amount?: number; academicYear?: string };

export const facilityService = {
  hostels: () => apiService.get<Hostel[]>('/hostels'),
  saveHostel: (hostel: Partial<Hostel>) =>
    hostel.id ? apiService.put<Hostel>(`/hostels/${hostel.id}`, hostel) : apiService.post<Hostel>('/hostels', hostel),
  removeHostel: (id: string) => apiService.delete<void>(`/hostels/${id}`),
  inHostel: (id: string) => apiService.get<FacilityPerson[]>(`/hostels/${id}/students`),
  onTransport: () => apiService.get<FacilityPerson[]>('/transport/students'),

  ofStudent: (studentId: string) => apiService.get<FacilityView>(`/students/${studentId}/facilities`),
  /** The server also makes the fee of the year. `note` is what is left to do by hand. */
  choose: (studentId: string, choice: FacilityChoice) =>
    apiService.put<{ facilities?: Facilities; note?: string }>(`/students/${studentId}/facilities`, choice),

  /** Hostel and transport fees that the current year still lacks. */
  missingFees: async () => (await apiService.get<{ missing: number }>('/fees/facilities')).missing,
  createMissingFees: async () => (await apiService.post<{ created: number }>('/fees/facilities')).created,
};
