import React, { useEffect, useState } from 'react';
import { Form } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { errorText } from '../services/api';
import { readable } from '../utils/format';

/** The day, the way of paying and the late fine of a payment. The fine follows the day the money came. */
export function usePaymentFields(forId: string | undefined, lateFine: (id: string, on: string) => Promise<number>, onError: (text: string) => void) {
  const { rules, today } = useSchool();
  const methods = rules?.paymentMethods || [];
  const [method, setMethod] = useState('');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState('');
  const [fineDue, setFineDue] = useState(0);
  const [fine, setFine] = useState('');
  const fines = !!rules?.lateFine?.enabled;

  useEffect(() => {
    setMethod('');
    setReference('');
    setPaidOn(today);
  }, [forId, today]);

  useEffect(() => {
    setFineDue(0);
    setFine('');
    if (!forId || !fines || !paidOn) return;
    let open = true;
    lateFine(forId, paidOn).then((due) => {
      if (!open) return;
      setFineDue(due);
      setFine(due ? String(due) : '');
    }).catch((err) => open && onError(errorText(err)));
    return () => { open = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forId, fines, paidOn]);

  return {
    methods, method, setMethod, reference, setReference, paidOn, setPaidOn, fineDue, fine, setFine,
    fineAmount: Number(fine) || 0,
    /** As the server wants it. */
    sent: { paymentMethod: method || methods[0], transactionId: reference.trim() || undefined, paidOn: paidOn || undefined, fine: Number(fine) || undefined },
  };
}

export const PaymentFields: React.FC<{ fields: ReturnType<typeof usePaymentFields>; balance: number }> = ({ fields: f, balance }) => {
  const { t } = useLang();
  const { money, today } = useSchool();
  return (
    <>
      {f.fineDue > 0 && (
        <Form.Group className="mb-3" controlId="payFine">
          <Form.Label>{t('Late fine')}</Form.Label>
          <Form.Control type="number" min={balance > 0 ? 0 : 0.01} max={f.fineDue} step="0.01" value={f.fine} onChange={(e) => f.setFine(e.target.value)} />
          <Form.Text className="text-muted">{t('What is not received now stays open: {amount} up to this day.', { amount: money(f.fineDue) })}</Form.Text>
        </Form.Group>
      )}
      <Form.Group className="mb-3" controlId="payDate">
        <Form.Label>{t('Received on')}</Form.Label>
        <Form.Control type="date" required max={today} value={f.paidOn} onChange={(e) => f.setPaidOn(e.target.value)} />
      </Form.Group>
      <Form.Group className="mb-3" controlId="payMethod">
        <Form.Label>{t('Method')}</Form.Label>
        <Form.Select value={f.method || f.methods[0] || ''} onChange={(e) => f.setMethod(e.target.value)}>
          {f.methods.map((m) => <option key={m} value={m}>{t(readable(m))}</option>)}
        </Form.Select>
      </Form.Group>
      <Form.Group controlId="payReference">
        <Form.Label>{t('Reference')}</Form.Label>
        <Form.Control placeholder={t('Transaction or cheque number')} value={f.reference} onChange={(e) => f.setReference(e.target.value)} />
      </Form.Group>
    </>
  );
};
