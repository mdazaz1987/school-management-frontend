import apiService from './api';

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
  active: boolean;
  salary?: number | null;
  daysInMonth: number;
  unpaidLeaveDays: number;
  daysNotEmployed: number;
  leaveDeduction: number;
  notEmployedDeduction: number;
  items: PayslipItem[];
  net: number;
  paid: boolean;
  paidOn?: string;
  paymentMethod?: string;
  reference?: string;
}

export interface Pay {
  salary?: number;
  bankName?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  panNumber?: string;
}

export interface SalaryPayment {
  teacherIds: string[];
  paidOn: string;
  paymentMethod: string;
  reference?: string;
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
  setPay: (teacherId: string, pay: Pay) => apiService.put<Pay>(`/payroll/teachers/${teacherId}/pay`, pay),
  /** The payslips of the signed-in teacher, the latest first. */
  mine: () => apiService.get<Payslip[]>('/payroll/mine'),
};
