import { Received } from '../services/feeAccountsService';
import { Fee, FeePayment } from '../types';
import { saveBlob } from './format';

export const received = (p: Pick<Received, 'amount' | 'fine'>) => p.amount + p.fine;

export const sumOf = <T>(all: T[], value: (one: T) => number) => Math.round(all.reduce((sum, one) => sum + value(one), 0) * 100) / 100;

/** Who took how much, and with what: one row for each person, one column for each way of paying that was used. */
export function byPersonAndMethod(payments: Received[], order: string[]) {
  const place = (method: string) => (order.indexOf(method) + order.length + 1) % (order.length + 1);
  const methods = Array.from(new Set(payments.map((p) => p.method || ''))).sort((a, b) => place(a) - place(b));
  const people = Array.from(new Set(payments.map((p) => p.receivedBy || '')))
    .map((id) => {
      const own = payments.filter((p) => (p.receivedBy || '') === id);
      return {
        id,
        name: own.find((p) => p.receivedByName)?.receivedByName || '',
        amounts: methods.map((m) => sumOf(own.filter((p) => (p.method || '') === m), received)),
        total: sumOf(own, received),
      };
    })
    .sort((a, b) => b.total - a.total);
  return { methods, people, totals: methods.map((m) => sumOf(payments.filter((p) => (p.method || '') === m), received)), total: sumOf(payments, received) };
}

const cents = (value: number) => Math.round(value * 100) / 100;

/** Every payment has a receipt of its own. Fees paid in older versions have no list of payments: they were paid in one go. */
export function paymentsOf(fee: Fee): FeePayment[] {
  if (fee.payments?.length) return fee.payments;
  if (!fee.paidAmount) return [];
  return [{ amount: fee.paidAmount, method: fee.paymentMethod, receiptNumber: fee.receiptNumber, date: fee.paidDate || '' }];
}

/** The payments the accountant asks the school admin to cancel. A receipt for several fees is one question. */
export function cancelRequests(fees: Fee[]): { fee: Fee; payment: FeePayment }[] {
  return fees.flatMap((fee) => (fee.payments || []).filter((p) => p.cancelAskedOn && !p.cancelledOn).map((payment) => ({ fee, payment })))
    .filter((a, i, all) => !a.payment.receiptNumber || all.findIndex((b) => b.payment.receiptNumber === a.payment.receiptNumber) === i);
}

export interface ReceiptLine {
  fee: Fee;
  payment: FeePayment;
  /** Of this fee, with this payment. */
  paidSoFar: number;
}

/** The payment of a fee, with what other fees of the student got on the same receipt. */
export function receiptLines(fee: Fee, shown: number, all: Fee[]): ReceiptLine[] {
  const line = (f: Fee, at: number): ReceiptLine => {
    const payments = paymentsOf(f);
    // Counted back from the total, which may hold more than the list of payments
    const later = payments.slice(at + 1).filter((p) => !p.cancelledOn).reduce((sum, p) => sum + p.amount, 0);
    return { fee: f, payment: payments[at], paidSoFar: cents((f.paidAmount || 0) - later) };
  };
  const first = line(fee, shown);
  const number = first.payment?.receiptNumber;
  if (!number) return first.payment ? [first] : [];
  const others = all.filter((f) => f.id !== fee.id).flatMap((f) => paymentsOf(f)
    .map((p, i) => (p.receiptNumber === number && !p.cancelledOn === !first.payment.cancelledOn ? [line(f, i)] : [])).flat());
  return [first, ...others].sort((a, b) => (a.fee.dueDate || '').localeCompare(b.fee.dueDate || ''));
}

/** How a sum is spread over the fees of a student: the parts due first are paid first. The server does the same. */
export function spread(fees: Fee[], amount: number): { fee: Fee; amount: number }[] {
  const parts = fees.filter((f) => f.status !== 'WAIVED')
    .flatMap((fee) => fee.instalments.filter((p) => p.amount > p.paid).map((p) => ({ fee, dueDate: p.dueDate || '', open: cents(p.amount - p.paid) })))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const got = new Map<Fee, number>();
  let left = cents(amount);
  parts.forEach(({ fee, open }) => {
    const here = Math.min(left, open);
    if (here <= 0) return;
    got.set(fee, cents((got.get(fee) || 0) + here));
    left = cents(left - here);
  });
  return Array.from(got, ([fee, sum]) => ({ fee, amount: sum }));
}

/** What is open of the parts whose day has come, without the late fine. */
export const dueUpTo = (fee: Fee, day: string) => (fee.status === 'WAIVED' ? 0
  : cents(fee.instalments.filter((p) => !p.dueDate || p.dueDate <= day).reduce((sum, p) => sum + Math.max(0, p.amount - p.paid), 0)));

export interface FeeGroup {
  name: string;
  charged: number;
  received: number;
  open: number;
  late: number;
}

/** What was charged, came in and is open, for each kind of fee or each class. Waived fees are left out. */
export function groupFees(fees: Fee[], nameOf: (fee: Fee) => string, today: string): FeeGroup[] {
  const groups = new Map<string, FeeGroup>();
  fees.filter((f) => f.status !== 'WAIVED').forEach((f) => {
    const name = nameOf(f);
    const g = groups.get(name) || { name, charged: 0, received: 0, open: 0, late: 0 };
    const late = f.instalments.filter((p) => p.dueDate && p.dueDate < today).reduce((sum, p) => sum + Math.max(0, p.amount - p.paid), 0);
    groups.set(name, {
      name, charged: cents(g.charged + f.netAmount), received: cents(g.received + (f.paidAmount || 0)), open: cents(g.open + f.balance), late: cents(g.late + late),
    });
  });
  return Array.from(groups.values());
}

/** All money that came in, with the late fines, one entry for each payment that counts. */
export const moneyIn = (fees: Fee[]) => fees.flatMap((f) => paymentsOf(f).filter((p) => !p.cancelledOn)
  .map((p) => ({ date: p.date || '', method: p.method || '', amount: cents(p.amount + (p.fine || 0)) })));

/** Rows as a file that Excel opens. A text that starts like a formula stays a text. */
export function csvOf(rows: (string | number | null | undefined)[][]): string {
  const cell = (value: string | number | null | undefined) => {
    if (typeof value === 'number') return String(value);
    const text = /^[=+\-@\t\r]/.test(value || '') ? `'${value}` : value || '';
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

/** The mark at the start tells Excel that the names may be in Hindi or Urdu. */
export const saveForExcel = (rows: (string | number | null | undefined)[][], name: string) =>
  saveBlob(new Blob([`\ufeff${csvOf(rows)}`], { type: 'text/csv;charset=utf-8' }), `${name}.csv`);
