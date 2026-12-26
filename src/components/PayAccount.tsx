import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { Account, payrollService, Payslip, QrChange } from '../services/payrollService';
import { readable } from '../utils/format';
import { Attachments } from './Attachments';
import { Facts, Section, useFields } from './Fields';
import { PHOTO_TYPES } from './PhotoUpload';
import { SecureImage } from './SecureImage';

const PICTURE = { maxWidth: '100%', maxHeight: 220, objectFit: 'contain' as const };

/** A picture that is chosen but not sent yet. */
const ChosenPicture: React.FC<{ file: File; alt: string }> = ({ file, alt }) => {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  return url ? <img src={url} alt={alt} className="border rounded" style={PICTURE} /> : null;
};

/**
 * Where a salary goes and how the teacher wants to get it. The QR code is a file, so the page sends it apart;
 * without {@code onQr} it is left out.
 */
export const PayAccountFields: React.FC<{
  account: Account; onChange: (part: Partial<Account>) => void;
  hasQr?: boolean; qrUrl?: string; qr?: QrChange; onQr?: (qr: QrChange) => void;
}> = ({ account, onChange, hasQr, qrUrl, qr, onQr }) => {
  const { t } = useLang();
  const { rules } = useSchool();
  const chooser = useRef<HTMLInputElement>(null);
  const { input, select } = useFields(account, onChange);
  const methods = rules?.paymentMethods || [];
  const upi = methods.includes('UPI') || account.payMethod === 'UPI';
  const saved = !!hasQr && qr === undefined;
  return (
    <Row>
      {select('payMethod', 'How the salary should be paid', methods.map((m) => ({ value: m, label: readable(m) })), { md: 12, empty: 'The school decides' })}
      {input('bankName', 'Bank', { maxLength: 100 })}
      {input('accountHolder', 'Name of the account holder', { maxLength: 100 })}
      {input('bankAccountNumber', 'Account number', { maxLength: 100, required: account.payMethod === 'BANK_TRANSFER' })}
      {input('ifscCode', 'Bank code (IFSC, SWIFT)', { maxLength: 100 })}
      {upi && input('upiId', 'UPI ID', { maxLength: 100, placeholder: 'name@bank', required: account.payMethod === 'UPI' && !!onQr && !saved && !qr })}
      {upi && onQr && (
        <Col md={6} className="mb-3">
          <Form.Label className="d-block">{t('UPI QR code')}</Form.Label>
          {qr && <ChosenPicture file={qr} alt={t('UPI QR code')} />}
          {saved && qrUrl && <SecureImage src={qrUrl} alt={t('UPI QR code')} className="border rounded" style={PICTURE} />}
          <Form.Control ref={chooser} type="file" className="d-none" aria-label={t('UPI QR code')} accept={PHOTO_TYPES} onChange={(e) => {
            const field = e.target as HTMLInputElement;
            const file = field.files?.[0];
            field.value = ''; // so that the same file can be chosen again
            if (file) onQr(file);
          }} />
          <div className="d-flex gap-2 mt-2">
            <Button size="sm" variant="outline-primary" onClick={() => chooser.current?.click()}><i className="bi bi-qr-code me-2"></i>{t('Choose a photo')}</Button>
            {(qr || saved) && <Button size="sm" variant="outline-danger" onClick={() => onQr(hasQr ? null : undefined)}>{t('Remove')}</Button>}
          </div>
        </Col>
      )}
    </Row>
  );
};

/** The account of the signed-in teacher, on their profile. */
export const MyPayAccount: React.FC = () => {
  const { t } = useLang();
  const [account, setAccount] = useState<Account>({});
  const [qr, setQr] = useState<QrChange>();
  const [version, setVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { data, error, setError, reload } = useLoad(payrollService.myAccount, []);
  useEffect(() => { if (data) setAccount(data); }, [data]);
  const loaded = !!data;
  useEffect(() => {
    // The link on the page My salary leads here
    if (loaded && window.location.hash === '#salary-account') document.getElementById('salary-account')?.scrollIntoView();
  }, [loaded]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      await payrollService.saveMyAccount(account, qr);
      setQr(undefined);
      setVersion((v) => v + 1);
      await reload();
      setSaved(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Salary account" hint="Only you, the school office and HR see this. The office is told when you change it.">
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{t(error)}</Alert>}
      {saved && <Alert variant="success" dismissible onClose={() => setSaved(false)}>{t('Saved.')}</Alert>}
      {data && (
        <Form onSubmit={save}>
          <PayAccountFields account={account} onChange={(part) => setAccount((a) => ({ ...a, ...part }))} hasQr={data.upiQr} qrUrl={payrollService.myQrUrl(version)} qr={qr} onQr={setQr} />
          <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save')}</Button>
        </Form>
      )}
    </Section>
  );
};

/** What the office needs in hand while it pays one teacher. */
export const PayTo: React.FC<{ slip: Payslip }> = ({ slip }) => {
  const { t } = useLang();
  return (
    <div className="border rounded p-3 mb-3 d-flex flex-wrap gap-3">
      <div className="flex-grow-1">
        <Facts facts={[
          ['Wants to be paid by', slip.payMethod && t(readable(slip.payMethod))], ['UPI ID', slip.upiId], ['Bank', slip.bankName],
          ['Name of the account holder', slip.accountHolder], ['Account number', slip.bankAccountNumber], ['Bank code (IFSC, SWIFT)', slip.ifscCode],
        ]} />
      </div>
      {slip.upiQr && <SecureImage src={payrollService.qrUrl(slip.teacherId)} alt={t('UPI QR code')} style={PICTURE} />}
    </div>
  );
};

/** The screenshot or receipt that shows a salary was sent. Only those who pay may add or replace it. */
export const PaymentProof: React.FC<{ slip: Payslip; mine?: boolean; onSaved?: () => void }> = ({ slip, mine, onSaved }) => {
  const { t } = useLang();
  const chooser = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!slip.paid || (mine && !slip.proof)) return null;
  const url = payrollService.proofUrl(slip, mine);
  const send = async (file: File) => {
    setSaving(true);
    setError('');
    try {
      await payrollService.setProof(slip.month, slip.teacherId, file);
      onSaved?.();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Card className="border-0 shadow-sm mt-4 d-print-none">
      <Card.Body>
        <h5>{t('Proof of the payment')}</h5>
        {error && <Alert variant="danger">{t(error)}</Alert>}
        {slip.proof
          ? /\.pdf$/i.test(slip.proof)
            ? <Attachments files={[slip.proof]} load={() => payrollService.proof(slip, mine)} />
            : <SecureImage key={slip.proof} src={url} alt={t('Proof of the payment')} className="border rounded" style={{ maxWidth: '100%', maxHeight: 520 }} />
          : <p className="text-muted">{t('Nothing added yet, for example a screenshot of the UPI payment.')}</p>}
        {!mine && (
          <div className="mt-3">
            <Form.Control ref={chooser} type="file" className="d-none" aria-label={t('Proof of the payment')} accept={`${PHOTO_TYPES},application/pdf`} onChange={(e) => {
              const field = e.target as HTMLInputElement;
              const file = field.files?.[0];
              field.value = '';
              if (file) send(file);
            }} />
            <Button size="sm" variant="outline-primary" disabled={saving} onClick={() => chooser.current?.click()}>
              <i className="bi bi-image me-2"></i>{saving ? t('Saving...') : t(slip.proof ? 'Replace the screenshot' : 'Add a screenshot')}
            </Button>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};
