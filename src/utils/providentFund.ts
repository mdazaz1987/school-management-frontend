import { ProvidentFund } from '../types';

/** What is paid for a full month; the server works out the same for the payslip. */
export function fundOf(fund: ProvidentFund, salary = 0, pfWages?: number) {
  const base = Math.min(pfWages || salary, salary);
  const wages = fund.wageCeiling > 0 ? Math.min(base, fund.wageCeiling) : base;
  return {
    wages,
    employee: Math.round((wages * fund.employeePercent) / 100),
    employer: Math.round((wages * fund.employerPercent) / 100),
  };
}
