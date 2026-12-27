import React from 'react';
import { Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { Payslip } from '../services/payrollService';
import { amountInWords } from '../utils/amountInWords';
import { formatDate, formatMonth, readable } from '../utils/format';
import { Facts } from './Fields';
import { Paper } from './Paper';

/** The payslip as it is printed. */
export const PayslipPaper: React.FC<{ slip: Payslip }> = ({ slip }) => {
  const { t } = useLang();
  const { rules, money } = useSchool();
  const earned: [string, number][] = [
    [t('Monthly salary'), slip.salary || 0],
    ...slip.items.filter((i) => !i.deduction).map((i): [string, number] => [i.name, i.amount]),
  ];
  const deducted: [string, number][] = [
    ...(slip.unpaidLeaveDays ? [[t('Leave without pay ({days} of {total} days)', { days: slip.unpaidLeaveDays, total: slip.daysInMonth }), slip.leaveDeduction] as [string, number]] : []),
    ...(slip.daysNotEmployed ? [[t('Not yet or no longer at the school ({days} of {total} days)', { days: slip.daysNotEmployed, total: slip.daysInMonth }), slip.notEmployedDeduction] as [string, number]] : []),
    ...(slip.pfDeduction ? [[t('Provident fund ({percent}% of {wages})', { percent: slip.pfPercent || 0, wages: money(slip.pfWages) }), slip.pfDeduction] as [string, number]] : []),
    ...slip.items.filter((i) => i.deduction).map((i): [string, number] => [i.name, i.amount]),
  ];
  const lines = (all: [string, number][], sign: 1 | -1) => all.map(([name, amount], i) => (
    <tr key={`${sign}-${i}`}><td>{name}</td><td className="text-end text-nowrap">{money(sign * amount)}</td></tr>
  ));
  return (
    <Paper title={<>{t('Payslip')}<div className="small">{formatMonth(slip.month)}</div></>}>
      <div className="row mb-3">
        <div className="col-6"><Facts facts={[['Name', slip.teacherName], ['Employee ID', slip.employeeId], ['Designation', t(slip.designation || '')], ['PF number (UAN)', slip.pfDeduction ? slip.uan : '']]} /></div>
        <div className="col-6"><Facts facts={[
          ...(slip.paymentMethod === 'UPI' && slip.upiId ? [['UPI ID', slip.upiId]] : [['Bank', slip.bankName], ['Account number', slip.bankAccountNumber]]) as [string, string][],
          ['Paid on', formatDate(slip.paidOn, '')],
          ['Method', slip.paymentMethod && t(readable(slip.paymentMethod))], ['Reference', slip.reference],
        ]} /></div>
      </div>
      <Table bordered>
        <thead><tr><th>{t('Particulars')}</th><th className="text-end">{t('Amount')}</th></tr></thead>
        <tbody>
          {lines(earned, 1)}
          {lines(deducted, -1)}
          <tr><th>{t('Net salary')}</th><th className="text-end">{money(slip.net)}</th></tr>
        </tbody>
      </Table>
      <p>{t('In words')}: {amountInWords(Math.max(0, slip.net), rules?.currency)}</p>
      {!!slip.pfEmployer && <p className="small">{t('The school pays {amount} into the provident fund on top of this salary.', { amount: money(slip.pfEmployer) })}</p>}
      {!slip.paid && <p className="fw-bold">{t('Not paid yet')}</p>}
    </Paper>
  );
};
