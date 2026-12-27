import { Received } from '../services/feeAccountsService';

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
