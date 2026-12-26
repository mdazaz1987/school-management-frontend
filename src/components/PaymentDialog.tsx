import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { errorText } from '../services/api';
import { feeService } from '../services/feeService';
import { Fee } from '../types';
import { formatDate, monthOfDay, readable } from '../utils/format';

/** Records money the office received for a fee, all of it or a part. */
export const PaymentDialog: React.FC<{ fee: Fee | null; onHide: () => void; onPaid: (fee: Fee) => void }> = ({ fee, onHide, onPaid }) => {
  const { t } = useLang();
  const { rules, money, today } = useSchool();
  const methods = rules?.paymentMethods || [];
  const [what, setWhat] = useState<'next' | 'due' | 'all' | 'other'>('other');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState('');
  const [fineDue, setFineDue] = useState(0);
  const [fine, setFine] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!fee) return;
    setWhat(fee.instalments.length > 1 && fee.nextAmount < fee.balance ? 'next' : 'other');
    setAmount(String(fee.balance));
    setMethod('');
    setReference('');
    setPaidOn(today);
    setError('');
  }, [fee, today]);

  // The fine follows the day the money came
  const feeId = fee?.id;
  const fines = !!rules?.lateFine?.enabled;
  useEffect(() => {
    setFineDue(0);
    setFine('');
    if (!feeId || !fines || !paidOn) return;
    let open = true;
    feeService.lateFine(feeId, paidOn).then((due) => {
      if (!open) return;
      setFineDue(due);
      setFine(due ? String(due) : '');
    }).catch((err) => open && setError(errorText(err)));
    return () => { open = false; };
  }, [feeId, fines, paidOn]);

  /** Several parts whose day has come */
  const late = (f: Fee) => Math.round(f.instalments.filter((p) => p.dueDate <= today).reduce((sum, p) => sum + p.amount - p.paid, 0) * 100) / 100;

  /** What the choice comes to, without the fine. */
  const chosen = (f: Fee) => (what === 'all' ? f.balance - f.fullPaymentDiscount : what === 'next' ? f.nextAmount : what === 'due' ? late(f) : Number(amount) || 0);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fee) return;
    setSaving(true);
    setError('');
    try {
      onPaid(await feeService.pay(fee.id, {
        ...(what === 'all' ? { atOnce: fee.fullPaymentDiscount > 0 } : { amount: what === 'next' ? fee.nextAmount : what === 'due' ? late(fee) : Number(amount) }), paymentMethod: method || methods[0], transactionId: reference.trim() || undefined, paidOn: paidOn || undefined, fine: Number(fine) || undefined }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={!!fee} onHide={onHide}>
      {fee && (
        <Form onSubmit={save}>
          <Modal.Header closeButton><Modal.Title>{t('Payment received')}</Modal.Title></Modal.Header>
          <Modal.Body>
            {error && <Alert variant="danger">{error}</Alert>}
            <p>{fee.studentName} • {t(readable(fee.feeType))}<br />{t('Still open')}: <strong>{money(fee.balance)}</strong></p>
            {fee.instalments.length > 1 && fee.nextAmount < fee.balance && (
              <div className="mb-3">
                <Form.Check
                  type="radio" name="pay-what" id="pay-next" checked={what === 'next'} onChange={() => setWhat('next')}
                  label={<>{fee.monthlyAmount ? monthOfDay(fee.dueDate) : t('The next part')}: <strong>{money(fee.nextAmount)}</strong> ({formatDate(fee.dueDate)})</>}
                />
                {late(fee) > fee.nextAmount && late(fee) < fee.balance && (
                  <Form.Check
                    type="radio" name="pay-what" id="pay-due" checked={what === 'due'} onChange={() => setWhat('due')}
                    label={<>{t('All that is due up to today')}: <strong>{money(late(fee))}</strong></>}
                  />
                )}
                <Form.Check
                  type="radio" name="pay-what" id="pay-all" checked={what === 'all'} onChange={() => setWhat('all')}
                  label={<>{t('All at once')}: <strong>{money(fee.balance - fee.fullPaymentDiscount)}</strong>{fee.fullPaymentDiscount > 0 && <span className="text-success"> ({t('Discount')} {money(fee.fullPaymentDiscount)})</span>}</>}
                />
                <Form.Check type="radio" name="pay-what" id="pay-other" checked={what === 'other'} onChange={() => setWhat('other')} label={t('Another amount')} />
              </div>
            )}
            {what === 'other' && fee.balance > 0 && <Form.Group className="mb-3" controlId="payAmount">
              <Form.Label>{t('Amount')}</Form.Label>
              <Form.Control type="number" required min={0.01} max={fee.balance} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Form.Group>}
            {fineDue > 0 && (
              <Form.Group className="mb-3" controlId="payFine">
                <Form.Label>{t('Late fine')}</Form.Label>
                <Form.Control type="number" min={fee.balance > 0 ? 0 : 0.01} max={fineDue} step="0.01" value={fine} onChange={(e) => setFine(e.target.value)} />
                <Form.Text className="text-muted">{t('What is not received now stays open: {amount} up to this day.', { amount: money(fineDue) })}</Form.Text>
              </Form.Group>
            )}
            <Form.Group className="mb-3" controlId="payDate">
              <Form.Label>{t('Received on')}</Form.Label>
              <Form.Control type="date" required max={today} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            </Form.Group>
            <Form.Group className="mb-3" controlId="payMethod">
              <Form.Label>{t('Method')}</Form.Label>
              <Form.Select value={method || methods[0] || ''} onChange={(e) => setMethod(e.target.value)}>
                {methods.map((m) => <option key={m} value={m}>{t(readable(m))}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group controlId="payReference">
              <Form.Label>{t('Reference')}</Form.Label>
              <Form.Control placeholder={t('Transaction or cheque number')} value={reference} onChange={(e) => setReference(e.target.value)} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            {fineDue > 0 && <span className="me-auto">{t('To receive')}: <strong>{money(chosen(fee) + (Number(fine) || 0))}</strong></span>}
            <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
            <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save payment')}</Button>
          </Modal.Footer>
        </Form>
      )}
    </Modal>
  );
};
