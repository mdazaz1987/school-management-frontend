import React, { useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/Page';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { resolveUrl } from '../services/api';
import { feeService } from '../services/feeService';
import { studentService } from '../services/studentService';
import { Fee, FeePayment, Student } from '../types';
import { amountInWords } from '../utils/amountInWords';
import { formatDate, fullName, readable } from '../utils/format';

/** Every payment has a receipt of its own. Fees paid in older versions have no list of payments: they were paid in one go. */
function paymentsOf(fee: Fee): FeePayment[] {
  if (fee.payments?.length) return fee.payments;
  if (!fee.paidAmount) return [];
  return [{ amount: fee.paidAmount, method: fee.paymentMethod, receiptNumber: fee.receiptNumber, date: fee.paidDate || '' }];
}

const Receipt: React.FC<{ fee: Fee; student: Student; payment: FeePayment; paidSoFar: number }> = ({ fee, student, payment, paidSoFar }) => {
  const { t } = useLang();
  const { school, rules, money } = useSchool();
  const a = school?.address;
  const parents = student.parentInfo;
  const name = [fee.feeDescription || t(readable(fee.feeType)), fee.term && `(${fee.term})`].filter(Boolean).join(' ');
  const whole = payment.amount === fee.netAmount;
  const rows: [string, number][] = whole
    ? [
      ...(fee.feeItems?.length ? fee.feeItems.map((i): [string, number] => [i.itemName, i.itemAmount]) : [[name, fee.amount] as [string, number]]),
      ...(fee.discountAmount ? [[t('Discount'), -fee.discountAmount] as [string, number]] : []),
    ]
    : [[`${name} - ${t('part payment')}`, payment.amount]];
  // The amounts include the tax; it is only shown separately
  const tax = rules?.gstin && rules.gstRate ? payment.amount - payment.amount / (1 + rules.gstRate) : 0;
  const details: [string, string | undefined][] = [
    ['Transaction ID', payment.transactionId], ['Transaction date', formatDate(payment.date)],
    ['Name of the student', fullName(student)], ['Receipt number', payment.receiptNumber],
    ['Father', parents?.fatherName || (parents?.motherName ? '' : parents?.guardianName)], ['Admission number', student.admissionNumber],
    ['Mother', parents?.motherName], ['Class', student.className],
    ['Roll number', student.rollNumber], ['Academic year', fee.academicYear || rules?.academicYear],
  ];
  return (
    <article className="paper fee-receipt" data-bs-theme="light">
      <header>
        <div className="receipt-logo">{school?.logo && <img src={resolveUrl(school.logo)} alt="" />}</div>
        <div className="receipt-school">
          <h1>{school?.name}</h1>
          <strong>{[[a?.street, a?.city, a?.state].filter(Boolean).join(', '), a?.zipCode].filter(Boolean).join(' - ')}</strong>
          {rules?.gstin && <div>{t('Tax number')}: {rules.gstin}</div>}
        </div>
      </header>
      <h2>{t('Fee receipt')}</h2>
      <dl>
        {details.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value || '-'}</dd></div>)}
      </dl>
      <table>
        <thead><tr><th className="receipt-number">{t('S. no.')}</th><th>{t('Particulars')}</th><th className="receipt-amount">{t('Amount')}</th></tr></thead>
        <tbody>
          {rows.map(([label, amount], i) => <tr key={i}><td>{i + 1}</td><td>{label}</td><td>{money(amount)}</td></tr>)}
          <tr><th colSpan={2} className="text-end">{t('Total amount')}</th><th>{money(payment.amount)}</th></tr>
          {tax > 0 && <tr><td colSpan={2} className="text-end">{t('Includes tax of {rate}%', { rate: Math.round((rules?.gstRate || 0) * 10000) / 100 })}</td><td>{money(tax)}</td></tr>}
          <tr><th colSpan={3}>{t('Received amount in words')}: {amountInWords(payment.amount, rules?.currency)}</th></tr>
        </tbody>
      </table>
      <p>
        {payment.method && <>{t('Received by {method}', { method: t(readable(payment.method)) })}<br /></>}
        {[payment.transactionId && `${t('Reference')}: ${payment.transactionId}`, payment.date && `${t('Date')}: ${formatDate(payment.date)}`].filter(Boolean).join(', ')}
        {!whole && <><br />{t('Fee')}: {money(fee.netAmount)}, {t('Paid so far')}: {money(paidSoFar)}, {t('Balance')}: {money(Math.max(0, fee.netAmount - paidSoFar))}</>}
      </p>
      <div className="receipt-sign">{t('Cashier / Manager')}</div>
      {rules?.receiptNote && <footer>{t('Note')}: {rules.receiptNote}</footer>}
    </article>
  );
};

export const FeeReceipt: React.FC = () => {
  const { id = '' } = useParams();
  const { t } = useLang();
  const { money } = useSchool();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState<number | null>(null);
  const { data, loading, error } = useLoad(async () => {
    const fee = await feeService.getById(id);
    return { fee, student: await studentService.getStudentById(fee.studentId) };
  }, [id]);
  const payments = data ? paymentsOf(data.fee) : [];
  const shown = chosen ?? payments.length - 1;
  const payment = payments[shown];
  // Counted back from the total, which may hold more than the list of payments
  const later = payments.slice(shown + 1).reduce((sum, p) => sum + p.amount, 0);

  return (
    <Page
      title={<span className="d-print-none">{t('Receipt')}</span>}
      actions={
        <>
          {payments.length > 1 && (
            <Form.Select className="w-auto" aria-label={t('Payment')} value={shown} onChange={(e) => setChosen(Number(e.target.value))}>
              {payments.map((p, i) => <option key={i} value={i}>{[formatDate(p.date), money(p.amount), p.receiptNumber].filter(Boolean).join(' • ')}</option>)}
            </Form.Select>
          )}
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>
          <Button disabled={!payment} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
        </>
      }
      error={error}
      loading={loading}
    >
      {data && !payment && <Alert variant="info">{t('Nothing has been paid for this fee yet.')}</Alert>}
      {data && payment && <Receipt fee={data.fee} student={data.student} payment={payment} paidSoFar={(data.fee.paidAmount || 0) - later} />}
    </Page>
  );
};
