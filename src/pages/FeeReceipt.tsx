import React, { useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/Page';
import { ReasonDialog } from '../components/ReasonDialog';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText, resolveUrl } from '../services/api';
import { feeService } from '../services/feeService';
import { FeePayer } from '../types';
import { amountInWords } from '../utils/amountInWords';
import { paymentsOf, ReceiptLine, receiptLines, sumOf } from '../utils/feeAccounts';
import { formatDate, monthOfDay, fullName, readable } from '../utils/format';

type Translate = ReturnType<typeof useLang>['t'];

/** What was paid for one fee, as it stands on the receipt. */
function rowsOf({ fee, payment, paidSoFar }: ReceiptLine, t: Translate): [string, number][] {
  const name = [fee.feeDescription || t(readable(fee.feeType)), fee.term && `(${fee.term})`].filter(Boolean).join(' ');
  // The months this payment was for: money fills them in their order
  let before = -(paidSoFar - payment.amount);
  const months = fee.monthlyAmount && !payment.cancelledOn ? fee.instalments.filter((p) => {
    const from = before;
    before += p.amount;
    return before > 0.004 && from < payment.amount - 0.004;
  }).map((p) => monthOfDay(p.dueDate)) : [];
  return payment.amount === fee.netAmount
    ? [
      ...(fee.feeItems?.length ? fee.feeItems.map((i): [string, number] => [i.itemName, i.itemAmount]) : [[name, fee.amount] as [string, number]]),
      ...(fee.discountAmount ? [[t('Discount'), -fee.discountAmount] as [string, number]] : []),
    ]
    : payment.amount <= 0 ? [] : [[`${name} - ${months.length ? Array.from(new Set([months[0], months[months.length - 1]])).join(' – ') : t('part payment')}`, payment.amount]];
}

const Receipt: React.FC<{ lines: ReceiptLine[]; payer: FeePayer }> = ({ lines, payer }) => {
  const { t } = useLang();
  const { school, rules, money } = useSchool();
  const a = school?.address;
  const { student } = payer;
  const { fee, payment } = lines[0];
  const amount = sumOf(lines, (l) => l.payment.amount);
  const received = sumOf(lines, (l) => l.payment.amount + (l.payment.fine || 0));
  const whole = lines.every((l) => l.payment.amount === l.fee.netAmount);
  const net = sumOf(lines, (l) => l.fee.netAmount);
  const paidSoFar = sumOf(lines, (l) => l.paidSoFar);
  const rows = lines.flatMap((l) => rowsOf(l, t));
  const fine = sumOf(lines, (l) => l.payment.fine || 0);
  // A fine that came alone names its fee
  if (fine > 0) rows.push([rows.length ? t('Late fine') : `${lines.map((l) => l.fee.feeDescription || t(readable(l.fee.feeType))).join(', ')} - ${t('Late fine')}`, fine]);
  // The amounts include the tax; it is only shown separately
  const tax = rules?.gstin && rules.gstRate ? amount - amount / (1 + rules.gstRate) : 0;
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
        {!whole && !payment.cancelledOn && <><br />{t('Fee')}: {money(net)}, {t('Paid so far')}: {money(paidSoFar)}, {t('Balance')}: {money(Math.max(0, net - paidSoFar))}</>}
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
  const [asking, setAsking] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [chosen, setChosen] = useState<number | null>(null);
  const { data, loading, error, reload } = useLoad(async () => {
    const [fee, payer] = await Promise.all([feeService.getById(id), feeService.payer(id)]);
    // One sum may have been for several fees
    return { fee, payer, all: await feeService.listByStudent(fee.studentId) };
  }, [id]);
  const payments = data ? paymentsOf(data.fee) : [];
  // The last one that counts
  const lastValid = payments.map((p) => !p.cancelledOn).lastIndexOf(true);
  const shown = chosen ?? (lastValid < 0 ? payments.length - 1 : lastValid);
  const payment = payments[shown];
  const lines = data && payment ? receiptLines(data.fee, shown, data.all) : [];
  const received = sumOf(lines, (l) => l.payment.amount + (l.payment.fine || 0));

  /** The accountant asks, the school admin decides. */
  const settle = async (work: Promise<unknown>) => {
    setAsking(false);
    setSaveError('');
    try {
      await work;
      setChosen(shown);
      reload();
    } catch (err) {
      setSaveError(errorText(err));
    }
  };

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
          {office && payment && !payment.cancelledOn && <Button variant="outline-danger" onClick={() => { setReason(payment.cancelAskReason || ''); setCancelling(true); }}>{t('Cancel this payment')}</Button>}
          {!office && hasRole('ACCOUNTANT') && payment && !payment.cancelledOn && !payment.cancelAskedOn && <Button variant="outline-danger" onClick={() => setAsking(true)}>{t('Ask to cancel')}</Button>}
          <Button disabled={!payment} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
        </>
      }
      error={error || saveError}
      loading={loading}
    >
      {data && !payment && <Alert variant="info">{t('Nothing has been paid for this fee yet.')}</Alert>}
      {payment?.cancelAskedOn && !payment.cancelledOn && (office || hasRole('ACCOUNTANT')) && (
        <Alert variant="warning" className="d-flex flex-wrap justify-content-between align-items-center gap-2 d-print-none">
          <span>{t('{name} asks to cancel this payment: {reason}', { name: payment.cancelAskedByName || '', reason: payment.cancelAskReason || '' })}{!office && <div>{t('The school admin decides.')}</div>}</span>
          {office && <Button size="sm" variant="outline-secondary" onClick={() => settle(feeService.keepPayment(id, payment.receiptNumber))}>{t('Leave the payment as it is')}</Button>}
        </Alert>
      )}
      {data && lines.length > 0 && <Receipt lines={lines} payer={data.payer} />}
      <ReasonDialog show={asking} title={t('Ask the school admin to cancel this payment?')} confirm={t('Ask to cancel')} onHide={() => setAsking(false)} onConfirm={(why) => settle(feeService.askToCancel(id, { receiptNumber: payment.receiptNumber, reason: why }))}>
        <p>{[money(received), payment?.receiptNumber].filter(Boolean).join(' • ')}. {t('For example because the amount is wrong, or the bank did not pay the cheque. Nothing changes until the admin agrees.')}</p>
      </ReasonDialog>
      <Modal show={cancelling} onHide={() => setCancelling(false)} centered>
        <Form onSubmit={cancel}>
          <Modal.Header closeButton><Modal.Title>{t('Cancel this payment?')}</Modal.Title></Modal.Header>
          <Modal.Body>
            {cancelError && <Alert variant="danger">{cancelError}</Alert>}
            <p>{[money(received), payment?.receiptNumber].filter(Boolean).join(' • ')}. {t('For a payment entered by mistake, or a cheque the bank did not pay. The amount is open again, the receipt is marked as cancelled, and the parents get a message.')}</p>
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
