import apiService from './api';
import { Fee, FeeClass, FeeItem, FeePayer, FeeStudent } from '../types';
import { classChoices } from '../utils/format';

const normalizeFee = (f: any): Fee => {
  const net = Number(f.finalAmount ?? f.amount ?? 0);
  const paid = Number(f.paidAmount ?? 0);
  return {
    ...f,
    feeType: f.feeType || '',
    amount: Number(f.amount ?? 0),
    discountAmount: Number(f.discount ?? 0),
    discountReason: f.remarks,
    netAmount: net,
    paidAmount: paid,
    balance: Number(f.balance ?? Math.max(0, net - paid)),
    lateFine: Number(f.lateFine ?? 0),
    payments: f.payments || [],
    // An older server knows no instalments
    instalments: f.instalments || [],
    nextAmount: Number(f.nextAmount ?? f.balance ?? 0),
    fullPaymentDiscount: Number(f.fullPaymentDiscount ?? 0),
    feeItems: f.feeItems || [],
  };
};

export interface FeeOptions {
  currency: string;
  paymentMethods: string[];
  paymentInstructions?: string;
  terms: string[];
  admissionFeeItems: FeeItem[];
  academicYear: string;
}

export interface FeeSummary {
  totalDue: number;
  totalPaid: number;
  pendingCount: number;
  totalFees: number;
}

/** A student as the fee desk sees them: whom to call, and the brothers and sisters with what they owe. */
export interface FeeFamily {
  student: FeeStudent;
  parentName?: string | null;
  phone?: string | null;
  left: boolean;
  siblings: { student: FeeStudent; owed: number }[];
}

const toPayload = (data: Partial<Fee>) => ({
  studentId: data.studentId,
  classId: data.classId,
  feeType: (data.feeType || '').toUpperCase(),
  feeDescription: data.feeDescription,
  amount: data.amount,
  discount: data.discountAmount,
  dueDate: data.dueDate || undefined,
  term: data.term,
  academicYear: data.academicYear,
  feeItems: data.feeItems,
  instalmentDates: data.instalmentDates,
  monthlyAmount: data.monthlyAmount ?? undefined,
  remarks: data.discountReason,
  status: data.status,
});

const list = async (url: string, params?: any) => ((await apiService.get<any[]>(url, params)) || []).map(normalizeFee);

export const feeService = {
  /** Students at the school, by a part of the name or admission number, or all of a class. */
  students: (params: { query?: string; classId?: string }) => apiService.get<FeeStudent[]>('/fees/students', params),
  /** The classes of now first; the closed ones have their year in the name. */
  classes: async (): Promise<FeeClass[]> => {
    const classes = await apiService.get<FeeClass[]>('/fees/classes');
    const names = classChoices(classes);
    return names.map(({ value, label }) => ({ ...classes.find((c) => c.id === value)!, fullClassName: label }));
  },
  payer: (id: string) => apiService.get<FeePayer>(`/fees/${id}/payer`),
  /** The days on which the parts of a fee would be due, spread over what is left of the year. */
  instalmentDates: (first: string, count: number, academicYear?: string) =>
    apiService.get<string[]>('/fees/instalment-dates', { first, count, academicYear }),
  /** Every month from the first day to the end of the academic year. */
  monthlyDates: (first: string, academicYear?: string) =>
    apiService.get<string[]>('/fees/instalment-dates', { first, academicYear, monthly: true }),
  options: () => apiService.get<FeeOptions>('/fees/options'),
  list: (params?: { classId?: string; status?: string }) => list('/fees', params),
  listByStudent: (studentId: string, params?: { status?: string; academicYear?: string }) =>
    list(`/fees/student/${studentId}`, params),
  getById: async (id: string) => normalizeFee(await apiService.get<any>(`/fees/${id}`)),
  create: async (data: Partial<Fee>) => normalizeFee(await apiService.post<any>('/fees', toPayload(data))),
  update: async (id: string, data: Partial<Fee>) => normalizeFee(await apiService.put<any>(`/fees/${id}`, toPayload(data))),
  remove: (id: string) => apiService.delete<void>(`/fees/${id}`),
  /** Records money the office received. No amount means all that is still open; atOnce also takes off the discount for that. */
  pay: async (id: string, data: { amount?: number; paymentMethod: string; transactionId?: string; atOnce?: boolean; paidOn?: string; fine?: number }) =>
    normalizeFee(await apiService.post<any>(`/fees/${id}/pay`, data)),
  /** One sum for all fees of a student, on one receipt; the parts due first are paid first. Gives back the fees that got a part of it. */
  payForStudent: async (studentId: string, data: { amount?: number; paymentMethod: string; transactionId?: string; paidOn?: string; fine?: number }) =>
    ((await apiService.post<any[]>(`/fees/student/${studentId}/pay`, data)) || []).map(normalizeFee),
  studentLateFine: (studentId: string, on?: string) => apiService.get<number>(`/fees/student/${studentId}/late-fine`, { on }),
  family: (studentId: string) => apiService.get<FeeFamily>(`/fees/student/${studentId}/family`),
  /** The accountant asks; only the school admin cancels, or keeps the payment. */
  askToCancel: async (id: string, data: { receiptNumber?: string; reason: string }) => normalizeFee(await apiService.post<any>(`/fees/${id}/ask-cancel`, data)),
  keepPayment: async (id: string, receiptNumber?: string) => normalizeFee(await apiService.post<any>(`/fees/${id}/keep-payment`, { receiptNumber })),
  /** The late fine that belongs to a payment received on this day. */
  lateFine: (id: string, on?: string) => apiService.get<number>(`/fees/${id}/late-fine`, { on }),
  /** Lets go of the late fine there is today. Only the school admin may do this. */
  waiveFine: async (id: string, reason: string) => normalizeFee(await apiService.post<any>(`/fees/${id}/waive-fine`, { reason })),
  /** For a payment entered by mistake; it stays in the list with the reason. Only the school admin may do this. */
  cancelPayment: async (id: string, data: { receiptNumber?: string; reason: string }) =>
    normalizeFee(await apiService.post<any>(`/fees/${id}/cancel-payment`, data)),
  applyDiscount: async (id: string, data: { discount: number; reason?: string }) =>
    normalizeFee(await apiService.post<any>(`/fees/${id}/discount`, data)),
  studentSummary: (studentId: string, params?: { academicYear?: string }) =>
    apiService.get<FeeSummary>(`/fees/student/${studentId}/summary`, params),
  createAdmissionFee: async (data: {
    studentId: string; academicYear?: string; term?: string; feeItems?: FeeItem[]; discount?: number; dueDate?: string; instalments?: number;
  }) => normalizeFee(await apiService.post<any>('/fees/admission', data)),
};
