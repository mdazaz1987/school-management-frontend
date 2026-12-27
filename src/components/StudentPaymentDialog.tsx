import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { errorText } from '../services/api';
import { feeService } from '../services/feeService';
import { Fee, FeeStudent } from '../types';
import { dueUpTo, spread, sumOf } from '../utils/feeAccounts';
import { fullName, readable } from '../utils/format';
import { PaymentFields, usePaymentFields } from './PaymentFields';

/** One sum for everything a student owes, with one receipt. */
export const StudentPaymentDialog: React.FC<{ show: boolean; student: FeeStudent; fees: Fee[]; onHide: () => void; onPaid: (fees: Fee[]) => void }> = ({ show, student, fees, onHide, onPaid }) => {
  const { t } = useLang();
  const { money, today } = useSchool();
  const [what, setWhat] = useState<'due' | 'all' | 'other'>('other');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fields = usePaymentFields(show ? student.id : undefined, feeService.studentLateFine, setError);

  const balance = sumOf(fees, (f) => f.balance);
  const due = sumOf(fees, (f) => dueUpTo(f, today));
  const partly = due > 0 && due < balance;
  useEffect(() => {
    if (!show) return;
    setWhat(partly ? 'due' : 'all');
    setAmount('');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const chosen = what === 'all' ? balance : what === 'due' ? due : Number(amount) || 0;
  const pays = spread(fees, chosen);
  const saves = fees.filter((f) => f.fullPaymentDiscount > 0);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      onPaid(await feeService.payForStudent(student.id, { amount: chosen, ...fields.sent }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide}>
      <Form onSubmit={save}>
        <Modal.Header closeButton><Modal.Title>{t('Payment received')}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{t(error)}</Alert>}
          <p>{[fullName(student), student.className].filter(Boolean).join(' • ')}<br />{t('Still open')}: <strong>{money(balance)}</strong></p>
          {balance > 0 && (
            <div className="mb-3">
              {partly && <Form.Check type="radio" name="pay-what" id="pay-due" checked={what === 'due'} onChange={() => setWhat('due')} label={<>{t('All that is due up to today')}: <strong>{money(due)}</strong></>} />}
              <Form.Check type="radio" name="pay-what" id="pay-all" checked={what === 'all'} onChange={() => setWhat('all')} label={<>{t('Everything that is open')}: <strong>{money(balance)}</strong></>} />
              <Form.Check type="radio" name="pay-what" id="pay-other" checked={what === 'other'} onChange={() => setWhat('other')} label={t('Another amount')} />
              {what === 'other' && <Form.Control className="mt-2" type="number" aria-label={t('Amount')} required autoFocus min={fields.fineAmount > 0 ? 0 : 0.01} max={balance} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />}
            </div>
          )}
          {pays.length > 0 && (
            <div className="small text-muted mb-3">
              {t('What is due first is paid first:')}
              {pays.map((p) => <div key={p.fee.id} className="d-flex justify-content-between"><span>{p.fee.feeDescription || t(readable(p.fee.feeType))}</span><span>{money(p.amount)}{p.amount < p.fee.balance && ` (${t('part payment')})`}</span></div>)}
            </div>
          )}
          {what !== 'other' && saves.length > 0 && <Alert variant="info" className="small py-2">{t('The discount for paying a fee at once is only given with "Payment received" beside that fee.')}</Alert>}
          <PaymentFields fields={fields} balance={balance} />
        </Modal.Body>
        <Modal.Footer>
          <span className="me-auto">{t('To receive')}: <strong>{money(chosen + fields.fineAmount)}</strong></span>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={saving || chosen + fields.fineAmount <= 0}>{saving ? t('Saving...') : t('Save payment')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};
