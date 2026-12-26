import { SchoolRules } from '../types';

/** Whether the school charges this kind of fee by the month. Hostel and transport amounts are then for a month, too. */
export const isMonthly = (rules: SchoolRules | null | undefined, feeType?: string) =>
  !!rules?.feePlans.find((p) => p.feeType === feeType)?.monthly;
