import { smallerPhoto } from '../utils/photo';
import apiService from './api';
import { uploadFile } from './uploads';

export interface PayslipItem {
  name: string;
  amount: number;
  /** Taken off the salary, such as an advance that is paid back. */
  deduction: boolean;
}

/** The salary of a teacher for one month. Until it is paid the server works it out anew each time. */
export interface Payslip {
  id: string;
  teacherId: string;
  month: string;
  teacherName: string;
  employeeId?: string;
  designation?: string;
  bankName?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  accountHolder?: string;
  upiId?: string;
  /** Whether the teacher has given a QR code. */
  upiQr?: boolean;
  /** How the teacher wants to be paid. */
  payMethod?: string;
  active: boolean;
  salary?: number | null;
  daysInMonth: number;
  unpaidLeaveDays: number;
  daysNotEmployed: number;
  leaveDeduction: number;
  notEmployedDeduction: number;
  items: PayslipItem[];
  /** The provident fund; missing from payslips that were paid before there was one. */
  pfMember?: boolean;
  uan?: string;
  pfWages?: number;
  pfPercent?: number;
  pfDeduction?: number;
  /** Paid by the school on top of the salary. */
  pfEmployer?: number;
  net: number;
  paid: boolean;
  paidOn?: string;
  paymentMethod?: string;
  reference?: string;
  /** The file that shows the money was sent, such as a screenshot of the UPI app. */
  proof?: string;
}

/** Where a salary goes, and how the teacher wants to get it. */
export interface Account {
  bankName?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  accountHolder?: string;
  upiId?: string;
  payMethod?: string;
}

export interface Pay extends Account {
  salary?: number;
  panNumber?: string;
  pfMember?: boolean;
  uan?: string;
  pfWages?: number;
  upiQr?: boolean;
}

/** A new picture, null to remove the saved one, undefined to leave it. */
export type QrChange = File | null | undefined;

export interface SalaryPayment {
  teacherIds: string[];
  paidOn: string;
  paymentMethod: string;
  reference?: string;
}

/** A new QR code goes first and a removed one last, as the server wants a UPI ID or a QR code when UPI is chosen. */
async function withQr<T>(url: string, qr: QrChange, save: () => Promise<T>): Promise<void> {
  if (qr) await uploadFile(url, await smallerPhoto(qr));
  await save();
  if (qr === null) await apiService.delete(url);
}

export const payrollService = {
  /** The month is written like "2026-12". */
  month: (month: string) => apiService.get<Payslip[]>(`/payroll/months/${month}`),
  one: (month: string, teacherId: string) => apiService.get<Payslip>(`/payroll/months/${month}/${teacherId}`),
  setItems: (month: string, teacherId: string, items: PayslipItem[]) =>
    apiService.put<Payslip>(`/payroll/months/${month}/${teacherId}/items`, items),
  pay: (month: string, payment: SalaryPayment) => apiService.post<Payslip[]>(`/payroll/months/${month}/pay`, payment),
  takeBack: (month: string, teacherId: string) => apiService.delete<Payslip>(`/payroll/months/${month}/${teacherId}/payment`),
  payOf: (teacherId: string) => apiService.get<Pay>(`/payroll/teachers/${teacherId}/pay`),
  setPay: (teacherId: string, pay: Pay, qr?: QrChange) =>
    withQr(`/payroll/teachers/${teacherId}/qr`, qr, () => apiService.put<Pay>(`/payroll/teachers/${teacherId}/pay`, pay)),
  /** Only the QR code, for the form of the teacher, which saves the rest itself. */
  setQr: (teacherId: string, qr: QrChange) => withQr(`/payroll/teachers/${teacherId}/qr`, qr, async () => undefined),
  qrUrl: (teacherId: string) => `/api/payroll/teachers/${teacherId}/qr`,

  setProof: async (month: string, teacherId: string, file: File) =>
    uploadFile<Payslip>(`/payroll/months/${month}/${teacherId}/proof`, await smallerPhoto(file)),
  proofUrl: (slip: Payslip, mine?: boolean) =>
    mine ? `/api/payroll/mine/${slip.month}/proof` : `/api/payroll/months/${slip.month}/${slip.teacherId}/proof`,
  proof(slip: Payslip, mine?: boolean) {
    return apiService.blob(this.proofUrl(slip, mine));
  },

  /** The account of the signed-in teacher. */
  myAccount: () => apiService.get<Pay>('/payroll/mine/account'),
  saveMyAccount: (account: Account, qr?: QrChange) =>
    withQr('/payroll/mine/qr', qr, () => apiService.put<Pay>('/payroll/mine/account', account)),
  /** The version makes the picture load again after a change. */
  myQrUrl: (version: number) => `/api/payroll/mine/qr?v=${version}`,
  /** The payslips of the signed-in teacher, the latest first. */
  mine: () => apiService.get<Payslip[]>('/payroll/mine'),
};
