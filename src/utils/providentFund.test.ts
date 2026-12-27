import { fundOf } from './providentFund';

const fund = { enabled: true, employeePercent: 12, employerPercent: 12, wageCeiling: 25000 };

test('takes the percentage in whole rupees', () => {
  expect(fundOf(fund, 20005)).toEqual({ wages: 20005, employee: 2401, employer: 2401 });
});

test('counts wages up to the limit, or all without one', () => {
  expect(fundOf(fund, 40000).employee).toBe(3000);
  expect(fundOf({ ...fund, wageCeiling: 0 }, 40000).employee).toBe(4800);
});

test('counts only basic pay and dearness allowance when they are given', () => {
  expect(fundOf(fund, 26000, 10000).employee).toBe(1200);
});
