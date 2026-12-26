import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { errorText } from '../services/api';
import { feeService } from '../services/feeService';
import { Fee } from '../types';
import { readable } from '../utils/format';

/** Records money the office received for a fee, all of it or a part. */
export const PaymentDialog: React.FC<{ fee: Fee | null; onHide: () => void; onPaid: (fee: Fee) => void }> = ({ fee, onHide, onPaid }) => {
  const { t } = useLang();
  const { rules, money } = useSchool();
  const methods = rules?.paymentMethods || [];
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!fee) return;
    setAmount(String(fee.balance));
    setMethod('');
    setReference('');
    setError('');
  }, [fee]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fee) return;
    setSaving(true);
    setError('');
    try {
      onPaid(await feeService.pay(fee.id, { amount: Number(amount), paymentMethod: method || methods[0], transactionId: reference.trim() || undefined }));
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
            <Form.Group className="mb-3" controlId="payAmount">
              <Form.Label>{t('Amount')}</Form.Label>
              <Form.Control type="number" required min={0.01} max={fee.balance} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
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
            <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
            <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save payment')}</Button>
          </Modal.Footer>
        </Form>
      )}
    </Modal>
  );
};
