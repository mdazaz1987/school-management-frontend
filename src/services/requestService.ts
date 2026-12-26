import apiService from './api';

export type RequestKind = 'GATE_PASS' | 'CERTIFICATE';

export interface OfficeRequest {
  id: string;
  studentId: string;
  studentName: string;
  admissionNumber?: string;
  className?: string;
  kind: RequestKind;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'USED';
  reason: string;
  requestedByName?: string;
  date?: string;
  time?: string;
  pickupPerson?: string;
  pickupPhone?: string;
  leftAt?: string;
  certificateName?: string;
  text?: string;
  number?: string;
  issuedOn?: string;
  officeComment?: string;
  createdAt: string;
}

export const requestService = {
  /** Of one student, or for the office of the whole school. */
  list: (studentId?: string) => apiService.get<OfficeRequest[]>('/requests', studentId ? { studentId } : undefined),
  gatePasses: () => apiService.get<OfficeRequest[]>('/requests/gate-passes'),
  create: (request: Partial<OfficeRequest>) => apiService.post<OfficeRequest>('/requests', request),
  /** The certificate with the details of the student filled in, and what the family still owes. */
  draft: (id: string) => apiService.get<{ text?: string; leaving: boolean; unpaid: number }>(`/requests/${id}/draft`),
  decide: (id: string, decision: { approve: boolean; comment?: string; text?: string }) =>
    apiService.put<OfficeRequest>(`/requests/${id}/decide`, decision),
  left: (id: string) => apiService.put<OfficeRequest>(`/requests/${id}/left`),
  cancel: (id: string) => apiService.delete<void>(`/requests/${id}`),
};
