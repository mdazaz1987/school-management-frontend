import React, { useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText, resolveUrl } from '../services/api';
import { feeService } from '../services/feeService';
import { Fee, FeePayer, FeePayment } from '../types';
import { amountInWords } from '../utils/amountInWords';
import { formatDate, monthOfDay, fullName, readable } from '../utils/format';

/** Every payment has a receipt of its own. Fees paid in older versions have no list of payments: they were paid in one go. */
function paymentsOf(fee: Fee): FeePayment[] {
  if (fee.payments?.length) return fee.payments;
  if (!fee.paidAmount) return [];
  return [{ amount: fee.paidAmount, method: fee.paymentMethod, receiptNumber: fee.receiptNumber, date: fee.paidDate || '' }];
}

const Receipt: React.FC<{ fee: Fee; payer: FeePayer; payment: FeePayment; paidSoFar: number }> = ({ fee, payer, payment, paidSoFar }) => {
  const { t } = useLang();
  const { school, rules, money } = useSchool();
  const a = school?.address;
  const { student } = payer;
  const name = [fee.feeDescription || t(readable(fee.feeType)), fee.term && `(${fee.term})`].filter(Boolean).join(' ');
  // The months this payment was for: money fills them in their order
  let before = -(paidSoFar - payment.amount);
  const months = fee.monthlyAmount && !payment.cancelledOn ? fee.instalments.filter((p) => {
    const from = before;
    before += p.amount;
    return before > 0.004 && from < payment.amount - 0.004;
  }).map((p) => monthOfDay(p.dueDate)) : [];
  const fine = payment.fine || 0;
  const received = payment.amount + fine;
  const whole = payment.amount === fee.netAmount;
  const rows: [string, number][] = whole
    ? [
      ...(fee.feeItems?.length ? fee.feeItems.map((i): [string, number] => [i.itemName, i.itemAmount]) : [[name, fee.amount] as [string, number]]),
      ...(fee.discountAmount ? [[t('Discount'), -fee.discountAmount] as [string, number]] : []),
    ]
    : payment.amount <= 0 ? [] : [[`${name} - ${months.length ? Array.from(new Set([months[0], months[months.length - 1]])).join(' – ') : t('part payment')}`, payment.amount]];
  if (fine > 0) rows.push([payment.amount > 0 ? t('Late fine') : `${name} - ${t('Late fine')}`, fine]);
  // The amounts include the tax; it is only shown separately
  const tax = rules?.gstin && rules.gstRate ? payment.amount - payment.amount / (1 + rules.gstRate) : 0;
  const details: [string, string | undefined][] = [
    ['Transaction ID', payment.transactionId], ['Transaction date', formatDate(payment.date)],
    ['Name of the student', fullName(student)], ['Receipt number', payment.receiptNumber],
    ['Father', payer.fatherName || (payer.motherName ? '' : payer.guardianName)], ['Admission number', student.admissionNumber],
    ['Mother', payer.motherName], ['Class', student.className],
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
      {payment.cancelledOn && <div className="receipt-cancelled">{t('Cancelled')} • {formatDate(payment.cancelledOn)}{payment.cancelReason && ` • ${payment.cancelReason}`}</div>}
      <dl>
        {details.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value || '-'}</dd></div>)}
      </dl>
      <table>
        <thead><tr><th className="receipt-number">{t('S. no.')}</th><th>{t('Particulars')}</th><th className="receipt-amount">{t('Amount')}</th></tr></thead>
        <tbody>
          {rows.map(([label, amount], i) => <tr key={i}><td>{i + 1}</td><td>{label}</td><td>{money(amount)}</td></tr>)}
          <tr><th colSpan={2} className="text-end">{t('Total amount')}</th><th>{money(received)}</th></tr>
          {tax > 0 && <tr><td colSpan={2} className="text-end">{t('Includes tax of {rate}%', { rate: Math.round((rules?.gstRate || 0) * 10000) / 100 })}</td><td>{money(tax)}</td></tr>}
          <tr><th colSpan={3}>{t('Received amount in words')}: {amountInWords(received, rules?.currency)}</th></tr>
        </tbody>
      </table>
      <p>
        {payment.method && <>{t('Received by {method}', { method: t(readable(payment.method)) })}<br /></>}
        {[payment.transactionId && `${t('Reference')}: ${payment.transactionId}`, payment.date && `${t('Date')}: ${formatDate(payment.date)}`].filter(Boolean).join(', ')}
        {!whole && !payment.cancelledOn && <><br />{t('Fee')}: {money(fee.netAmount)}, {t('Paid so far')}: {money(paidSoFar)}, {t('Balance')}: {money(Math.max(0, fee.netAmount - paidSoFar))}</>}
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
  const { hasRole } = useAuth();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [chosen, setChosen] = useState<number | null>(null);
  const { data, loading, error, reload } = useLoad(async () => {
    const [fee, payer] = await Promise.all([feeService.getById(id), feeService.payer(id)]);
    return { fee, payer };
  }, [id]);
  const payments = data ? paymentsOf(data.fee) : [];
  // The last one that counts
  const lastValid = payments.map((p) => !p.cancelledOn).lastIndexOf(true);
  const shown = chosen ?? (lastValid < 0 ? payments.length - 1 : lastValid);
  const payment = payments[shown];
  // Counted back from the total, which may hold more than the list of payments
  const later = payments.slice(shown + 1).filter((p) => !p.cancelledOn).reduce((sum, p) => sum + p.amount, 0);

  const cancel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setCancelError('');
    try {
      await feeService.cancelPayment(id, { receiptNumber: payment.receiptNumber, reason });
      setCancelling(false);
      setReason('');
      setChosen(shown);
      reload();
    } catch (err) {
      setCancelError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page
      title={<span className="d-print-none">{t('Receipt')}</span>}
      actions={
        <>
          {payments.length > 1 && (
            <Form.Select className="w-auto" aria-label={t('Payment')} value={shown} onChange={(e) => setChosen(Number(e.target.value))}>
              {payments.map((p, i) => <option key={i} value={i}>{[formatDate(p.date), money(p.amount + (p.fine || 0)), p.receiptNumber, p.cancelledOn && t('Cancelled')].filter(Boolean).join(' • ')}</option>)}
            </Form.Select>
          )}
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>
          {office && payment && !payment.cancelledOn && <Button variant="outline-danger" onClick={() => setCancelling(true)}>{t('Cancel this payment')}</Button>}
          <Button disabled={!payment} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
        </>
      }
      error={error}
      loading={loading}
    >
      {data && !payment && <Alert variant="info">{t('Nothing has been paid for this fee yet.')}</Alert>}
      {data && payment && <Receipt fee={data.fee} payer={data.payer} payment={payment} paidSoFar={(data.fee.paidAmount || 0) - later} />}
      <Modal show={cancelling} onHide={() => setCancelling(false)} centered>
        <Form onSubmit={cancel}>
          <Modal.Header closeButton><Modal.Title>{t('Cancel this payment?')}</Modal.Title></Modal.Header>
          <Modal.Body>
            {cancelError && <Alert variant="danger">{cancelError}</Alert>}
            <p>{[money((payment?.amount || 0) + (payment?.fine || 0)), payment?.receiptNumber].filter(Boolean).join(' • ')}. {t('For a payment entered by mistake. The amount is open again, the receipt is marked as cancelled, and the parents get a message.')}</p>
            <Form.Group controlId="cancelReason">
              <Form.Label>{t('Reason')}</Form.Label>
              <Form.Control required maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setCancelling(false)}>{t('Back')}</Button>
            <Button type="submit" variant="danger" disabled={saving}>{saving ? t('Saving...') : t('Cancel this payment')}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Page>
  );
};
