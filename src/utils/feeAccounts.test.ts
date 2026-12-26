import { Received } from '../services/feeAccountsService';
import { byPersonAndMethod } from './feeAccounts';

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
