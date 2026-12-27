import { Received } from '../services/feeAccountsService';
import { Fee } from '../types';
import { byPersonAndMethod, csvOf, dueUpTo, groupFees, receiptLines, spread } from './feeAccounts';

const paid = (receivedBy: string | null, method: string | null, amount: number, fine = 0) =>
  ({ feeId: 'f', fee: 'Tuition', receivedBy, receivedByName: receivedBy && `Name ${receivedBy}`, method, amount, fine }) as Received;

test('cash and UPI are apart for everybody who took money, with the late fine in them', () => {
  const sheet = byPersonAndMethod([paid('a', 'UPI', 500), paid('a', 'CASH', 1000, 50), paid('b', 'CASH', 200.1), paid(null, null, 70)], ['CASH', 'UPI']);
  expect(sheet.methods).toEqual(['CASH', 'UPI', '']);
  expect(sheet.people.map((p) => [p.name, p.amounts, p.total])).toEqual([
    ['Name a', [1050, 500, 0], 1550],
    ['Name b', [200.1, 0, 0], 200.1],
    ['', [0, 0, 70], 70],
  ]);
  expect(sheet.totals).toEqual([1250.1, 500, 70]);
  expect(sheet.total).toBe(1820.1);
});

test('nothing came in', () => {
  expect(byPersonAndMethod([], ['CASH'])).toEqual({ methods: [], people: [], totals: [], total: 0 });
});

const fee = (id: string, parts: [string, number, number][], more: Partial<Fee> = {}): Fee => {
  const sum = (at: 1 | 2) => parts.reduce((total, p) => total + p[at], 0);
  return {
    id, instalments: parts.map(([dueDate, amount, paidOf]) => ({ dueDate, amount, paid: paidOf })), dueDate: parts[0][0], netAmount: sum(1), paidAmount: sum(2),
    balance: sum(1) - sum(2), status: 'PARTIAL', payments: [], ...more,
  } as unknown as Fee;
};

test('one sum goes to the parts due first, whichever fee they belong to', () => {
  const tuition = fee('t', [['2026-10-01', 500, 0], ['2027-01-01', 500, 0]]);
  const exam = fee('e', [['2026-12-01', 300, 0]]);
  const waived = fee('w', [['2026-01-01', 90, 0]], { status: 'WAIVED' });
  const of = (amount: number) => spread([exam, tuition, waived], amount).map((s) => [s.fee.id, s.amount]);
  expect(of(700)).toEqual([['t', 500], ['e', 200]]);
  expect(of(835.5)).toEqual([['t', 535.5], ['e', 300]]);
  expect(of(0)).toEqual([]);
  expect(dueUpTo(tuition, '2026-12-01')).toBe(500);
  expect(dueUpTo(waived, '2026-12-01')).toBe(0);
});

test('a receipt shows all fees that were paid with it, but not a cancelled one beside a valid one', () => {
  const p = (receiptNumber: string, amount: number, cancelledOn?: string) => ({ receiptNumber, amount, date: '2026-12-02', cancelledOn });
  const tuition = fee('t', [['2026-10-01', 500, 400]], { payments: [p('R1', 300), p('R2', 100)] });
  const exam = fee('e', [['2026-09-01', 300, 300]], { payments: [p('R1', 300)] });
  const other = fee('o', [['2026-08-01', 300, 0]], { payments: [p('R1', 300, '2026-12-03')] });
  const lines = receiptLines(tuition, 0, [tuition, exam, other]);
  expect(lines.map((l) => [l.fee.id, l.payment.amount, l.paidSoFar])).toEqual([['e', 300, 300], ['t', 300, 300]]);
  expect(receiptLines(fee('n', [['2026-10-01', 1, 0]]), 0, [])).toEqual([]);
});

test('the summary adds up what was charged, came in, is open and is late', () => {
  const groups = groupFees([
    fee('a', [['2026-10-01', 500, 200], ['2027-01-01', 500, 0]]), fee('b', [['2026-12-27', 100, 0]]), fee('c', [['2026-01-01', 70, 0]], { status: 'WAIVED' }),
  ], () => 'x', '2026-12-27');
  expect(groups).toEqual([{ name: 'x', charged: 1100, received: 200, open: 900, late: 300 }]);
});

test('a file for Excel keeps commas in their place and starts no formula', () => {
  expect(csvOf([['Name', 'Amount'], ['Roy, A "Bo"', 12.5], ['=1+1', null], ['+91 90000', 0]])).toBe('Name,Amount\r\n"Roy, A ""Bo""",12.5\r\n\'=1+1,\r\n\'+91 90000,0');
});
