import apiService from './api';

/** One payment as the fee desk accounts for it. */
export interface Received {
  feeId: string;
  /** The day the money came. */
  date?: string | null;
  /** The day it was entered; missing for payments of older versions. */
  enteredOn?: string | null;
  receiptNumber?: string | null;
  studentName?: string | null;
  className?: string | null;
  fee: string;
  method?: string | null;
  transactionId?: string | null;
  amount: number;
  fine: number;
  receivedBy?: string | null;
  receivedByName?: string | null;
  cancelledOn?: string | null;
  cancelReason?: string | null;
  cancelledByName?: string | null;
}

export interface Owing {
  studentId: string;
  studentName?: string | null;
  classId?: string | null;
  className?: string | null;
  rollNumber?: string | null;
  admissionNumber?: string | null;
  parentName?: string | null;
  phone?: string | null;
  /** No longer at the school. */
  left: boolean;
  since?: string | null;
  amount: number;
  fine: number;
  fees: { feeId: string; fee: string; since?: string | null; amount: number; fine: number }[];
}

export const feeAccountsService = {
  collection: (from: string, to: string) =>
    apiService.get<{ from: string; to: string; payments: Received[]; cancelled: Received[] }>('/fees/collection', { from, to }),
  defaulters: () => apiService.get<Owing[]>('/fees/defaulters'),
};
