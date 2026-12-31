import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Modal, Row } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useFields } from '../components/Fields';
import { PHOTO_TYPES } from '../components/PhotoUpload';
import { PayAccountFields, PayTo } from '../components/PayAccount';
import { ProvidentFundFields } from '../components/ProvidentFund';
import { Empty, Page, StatCard } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { Pay, payrollService, Payslip, PayslipItem, QrChange } from '../services/payrollService';
import { formatDate, formatMonth, readable } from '../utils/format';

/** A form in a dialog: saves, shows what went wrong and closes when all is well. */
const FormDialog: React.FC<{
  title: string; subtitle?: string; button?: string; size?: 'lg'; disabled?: boolean;
  onHide: () => void; onSave: () => Promise<unknown>; onSaved: () => void; children: React.ReactNode;
}> = ({ title, subtitle, button = 'Save', size, disabled, onHide, onSave, onSaved, children }) => {
  const { t } = useLang();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave();
      onSaved();
    } catch (err) {
      setError(errorText(err));
      setSaving(false);
    }
  };
  return (
    <Modal show size={size} onHide={onHide}>
      <Form onSubmit={save}>
        <Modal.Header closeButton><Modal.Title>{t(title)}{subtitle && <div className="fs-6 text-muted">{subtitle}</div>}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{t(error)}</Alert>}
          {children}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={saving || disabled}>{saving ? t('Saving...') : t(button)}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

type DialogProps = { onHide: () => void; onSaved: () => void };

/** What a teacher earns every month, and the account it goes to. */
const PayDialog: React.FC<DialogProps & { slip: Payslip }> = ({ slip, ...rest }) => {
  const [pay, setPay] = useState<Pay>({});
  const [qr, setQr] = useState<QrChange>();
  const { data, error } = useLoad(() => payrollService.payOf(slip.teacherId), [slip.teacherId]);
  const change = (part: Partial<Pay>) => setPay((p) => ({ ...p, ...part }));
  const { input } = useFields(pay, change);
  useEffect(() => { if (data) setPay(data); }, [data]);
  return (
    <FormDialog title="Salary and bank account" subtitle={slip.teacherName} size="lg" disabled={!data} onSave={() => payrollService.setPay(slip.teacherId, pay, qr)} {...rest}>
      {error && <Alert variant="danger">{error}</Alert>}
      <Row>
        {input('salary', 'Monthly salary', { type: 'number', min: 0, step: 0.01, required: true, md: 12, hint: 'For a full month, before deductions. Months that are already paid stay as they are.' })}
      </Row>
      <ProvidentFundFields job={pay} onChange={change} />
      {data && <PayAccountFields account={pay} onChange={change} hasQr={data.upiQr} qrUrl={payrollService.qrUrl(slip.teacherId)} qr={qr} onQr={setQr} />}
      <Row>{input('panNumber', 'Tax number of the person')}</Row>
    </FormDialog>
  );
};

type ItemDraft = { name: string; amount: string; deduction: boolean };

/** Allowances and deductions of one month. */
const ItemsDialog: React.FC<DialogProps & { slip: Payslip }> = ({ slip, ...rest }) => {
  const { t } = useLang();
  const [items, setItems] = useState<ItemDraft[]>(() =>
    slip.items.length ? slip.items.map((i) => ({ ...i, amount: String(i.amount) })) : [{ name: '', amount: '', deduction: false }]);
  const change = (at: number, part: Partial<ItemDraft>) => setItems((all) => all.map((x, i) => (i === at ? { ...x, ...part } : x)));
  const save = () => payrollService.setItems(slip.month, slip.teacherId,
    items.filter((i) => i.name.trim() || i.amount).map((i): PayslipItem => ({ ...i, amount: Number(i.amount) })));
  return (
    <FormDialog title="Allowances and deductions" subtitle={`${slip.teacherName} • ${formatMonth(slip.month)}`} size="lg" onSave={save} {...rest}>
      <p className="text-muted small">{t('Only for this month. Leave without pay is taken off by itself.')}</p>
      {items.map((x, i) => (
        <Row key={i} className="g-2 mb-2">
          <Col sm={3}>
            <Form.Select aria-label={t('Kind')} value={x.deduction ? '-' : '+'} onChange={(e) => change(i, { deduction: e.target.value === '-' })}>
              <option value="+">{t('Add')}</option>
              <option value="-">{t('Take off')}</option>
            </Form.Select>
          </Col>
          <Col sm={5}><Form.Control aria-label={t('Name')} placeholder={t(x.deduction ? 'For example: advance' : 'For example: allowance')} maxLength={80} required={!!x.amount} value={x.name} onChange={(e) => change(i, { name: e.target.value })} /></Col>
          <Col xs={9} sm={3}><Form.Control aria-label={t('Amount')} placeholder={t('Amount')} type="number" min={0.01} step={0.01} required={!!x.name.trim()} value={x.amount} onChange={(e) => change(i, { amount: e.target.value })} /></Col>
          <Col xs={3} sm={1}><Button variant="outline-danger" title={t('Remove')} aria-label={t('Remove')} onClick={() => setItems((all) => all.filter((_, n) => n !== i))}><i className="bi bi-trash"></i></Button></Col>
        </Row>
      ))}
      <Button size="sm" variant="outline-primary" onClick={() => setItems((all) => [...all, { name: '', amount: '', deduction: false }])}>{t('Add an item')}</Button>
    </FormDialog>
  );
};

/** Records that the school has paid the chosen salaries. */
const PaidDialog: React.FC<DialogProps & { month: string; slips: Payslip[]; onProofFailed: (reason: string) => void }> = ({ month, slips, onProofFailed, ...rest }) => {
  const { t } = useLang();
  const { rules, money, today } = useSchool();
  const methods = rules?.paymentMethods || [];
  const one = slips.length === 1 ? slips[0] : null;
  // What all of them ask for, when it is the same
  const wish = slips.every((s) => s.payMethod === slips[0].payMethod) ? slips[0].payMethod : undefined;
  const [form, setForm] = useState({
    paidOn: today, reference: '',
    paymentMethod: wish && methods.includes(wish) ? wish : methods.includes('BANK_TRANSFER') ? 'BANK_TRANSFER' : methods[0] || '',
  });
  const [proof, setProof] = useState<File>();
  const { input, select } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  const save = async () => {
    await payrollService.pay(month, { ...form, teacherIds: slips.map((s) => s.teacherId) });
    if (!one || !proof) return;
    // The payment is recorded by now, so this must not look as if it could be done again
    await payrollService.setProof(month, one.teacherId, proof).catch((e) => onProofFailed(errorText(e)));
  };
  return (
    <FormDialog title="Mark as paid" subtitle={formatMonth(month)} button="Mark as paid" onSave={save} {...rest}>
      <p>
        {t('Teachers')}: <strong>{slips.length}</strong> • {t('Total')}: <strong>{money(slips.reduce((sum, s) => sum + s.net, 0))}</strong>
        {one && <> • {one.teacherName}</>}
        <br /><span className="text-muted small">{t('The app sends no money. Pay from the bank of the school first, then record it here. The teachers are told.')}</span>
      </p>
      {one && <PayTo slip={one} />}
      <Row>
        {input('paidOn', 'Paid on', { type: 'date', required: true, max: today })}
        {select('paymentMethod', 'Method', methods.map((m) => ({ value: m, label: readable(m) })), { required: true })}
        {input('reference', 'Reference', { md: 12, placeholder: t('Transaction or cheque number') })}
      </Row>
      {one ? (
        <Form.Group controlId="proof">
          <Form.Label>{t('Screenshot of the payment')}</Form.Label>
          <Form.Control type="file" accept={`${PHOTO_TYPES},application/pdf`} onChange={(e) => setProof((e.target as HTMLInputElement).files?.[0])} />
          <Form.Text className="text-muted">{t('Not required. The teacher sees it with the payslip.')}</Form.Text>
        </Form.Group>
      ) : <p className="text-muted small mb-0">{t('To add a screenshot, choose one teacher at a time, or add it later from the payslip.')}</p>}
    </FormDialog>
  );
};

/** The salaries of all teachers for a month. */
export const Payroll: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { money, today } = useSchool();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [params, setParams] = useSearchParams();
  const thisMonth = today.slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.get('month') || '') ? params.get('month')! : thisMonth;
  const [chosen, setChosen] = useState<string[]>([]);
  const [open, setOpen] = useState<{ kind: 'pay' | 'items' | 'back'; slip: Payslip } | null>(null);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState('');
  const [proofError, setProofError] = useState('');
  const { data, loading, error, setError, reload } = useLoad(() => payrollService.month(month), [month, user?.schoolId]);
  useEffect(() => setChosen([]), [month]);

  const slips = data || [];
  const payable = slips.filter((s) => !s.paid && s.salary && s.net > 0);
  const selected = payable.filter((s) => chosen.includes(s.teacherId));
  const sum = (of: Payslip[]) => money(of.reduce((total, s) => total + Math.max(0, s.net), 0));
  const fund = (part: 'pfDeduction' | 'pfEmployer') => slips.reduce((total, s) => total + (s[part] || 0), 0);
  const saved = (text: string) => { setOpen(null); setPaying(false); setChosen([]); setMessage(text); reload(); };
  const takeBack = async (slip: Payslip) => {
    setOpen(null);
    try {
      await payrollService.takeBack(slip.month, slip.teacherId);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('Salaries')}
      actions={
        <>
          <Form.Control type="month" className="w-auto" aria-label={t('Month')} max={thisMonth} value={month} onChange={(e) => e.target.value && setParams({ month: e.target.value }, { replace: true })} />
          <Button disabled={!selected.length} onClick={() => setPaying(true)}><i className="bi bi-check2-circle me-2"></i>{t('Mark as paid')}{selected.length > 0 && ` (${selected.length})`}</Button>
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading && !data}
    >
      <Row className="g-3 mb-3">
        <Col xs={6} md={4}><StatCard label={t('Salaries of {month}', { month: formatMonth(month) })} value={sum(slips)} icon="bi-wallet2" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Paid')} value={sum(slips.filter((s) => s.paid))} icon="bi-check-circle" color="success" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Still to pay')} value={sum(slips.filter((s) => !s.paid))} icon="bi-hourglass" color="warning" /></Col>
      </Row>
      {proofError && <Alert variant="warning" dismissible onClose={() => setProofError('')}>{t('The payment was saved, but the screenshot was not. Add it from the payslip.')} {t(proofError)}</Alert>}
      {month === thisMonth && slips.some((s) => !s.paid) && <Alert variant="info">{t('This month is not over yet. Leave without pay that comes later can still change a salary until it is paid.')}</Alert>}
      {fund('pfDeduction') + fund('pfEmployer') > 0 && (
        <p className="text-muted">
          {t('Provident fund of this month')}: <strong>{money(fund('pfDeduction') + fund('pfEmployer'))}</strong> ({t('from the teachers {employee}, from the school {employer}', { employee: money(fund('pfDeduction')), employer: money(fund('pfEmployer')) })})
        </p>
      )}
      <Card className="border-0 shadow-sm">
        {slips.length === 0 ? <Empty icon="bi-wallet2">{t('Nobody worked at the school in this month')}</Empty> : (
          <ListTable>
            <thead>
              <tr>
                <th><Form.Check aria-label={t('Select all')} disabled={!payable.length} checked={payable.length > 0 && selected.length === payable.length} onChange={(e) => setChosen(e.target.checked ? payable.map((s) => s.teacherId) : [])} /></th>
                <th data-title>{t('Teacher')}</th><th className="text-end">{t('Monthly salary')}</th><th className="text-end">{t('Without pay')}</th>
                <th className="text-end">{t('Allowances and deductions')}</th><th className="text-end">{t('Net salary')}</th><th>{t('Status')}</th><th></th>
              </tr>
            </thead>
            <tbody>
              {slips.map((s) => {
                const cut = s.leaveDeduction + s.notEmployedDeduction;
                return (
                  <tr key={s.id}>
                    <td>{payable.includes(s) && <Form.Check aria-label={s.teacherName} checked={chosen.includes(s.teacherId)} onChange={(e) => setChosen(e.target.checked ? [...chosen, s.teacherId] : chosen.filter((x) => x !== s.teacherId))} />}</td>
                    <td><strong>{s.teacherName}</strong> {!s.active && <Badge bg="secondary">{t('Left the school')}</Badge>}<div className="small text-muted">{[s.employeeId, t(s.designation || '')].filter(Boolean).join(' • ')}</div>
                      {!s.paid && s.payMethod && <div className="small text-muted">{t('Wants to be paid by')}: {t(readable(s.payMethod))}</div>}</td>
                    <td className="text-end text-nowrap">{s.salary ? money(s.salary) : <Button size="sm" variant="outline-warning" disabled={s.paid} onClick={() => setOpen({ kind: 'pay', slip: s })}>{t('Enter the salary')}</Button>}</td>
                    <td className="text-end">
                      {cut > 0 && <span className="text-danger text-nowrap">{money(-cut)}</span>}
                      {s.unpaidLeaveDays > 0 && <div className="small text-muted">{t('Leave: {days} days', { days: s.unpaidLeaveDays })}</div>}
                      {s.daysNotEmployed > 0 && <div className="small text-muted">{t('Not at the school: {days} days', { days: s.daysNotEmployed })}</div>}
                    </td>
                    <td className="text-end">
                      {!!s.pfDeduction && <div className="small text-danger">{t('PF')}: {money(-s.pfDeduction)}</div>}
                      {s.items.map((i, n) => <div key={n} className={`small ${i.deduction ? 'text-danger' : 'text-success'}`}>{i.name}: {money(i.deduction ? -i.amount : i.amount)}</div>)}
                    </td>
                    <td className="text-end text-nowrap"><strong>{s.salary || s.paid ? money(s.net) : '-'}</strong></td>
                    <td>
                      <Badge bg={s.paid ? 'success' : 'warning'} text={s.paid ? undefined : 'dark'}>{t(s.paid ? 'Paid' : 'Not paid')}</Badge>
                      {s.paid && <div className="small text-muted text-nowrap">{formatDate(s.paidOn)}{s.proof && <i className="bi bi-paperclip ms-1" title={t('Proof of the payment')}></i>}</div>}
                    </td>
                    <td className="text-end text-nowrap">
                      {!s.paid && <Button size="sm" variant="outline-secondary" className="me-2" title={t('Allowances and deductions')} aria-label={t('Allowances and deductions')} disabled={!s.salary} onClick={() => setOpen({ kind: 'items', slip: s })}><i className="bi bi-plus-slash-minus"></i></Button>}
                      {!s.paid && <Button size="sm" variant="outline-secondary" className="me-2" title={t('Salary and bank account')} aria-label={t('Salary and bank account')} onClick={() => setOpen({ kind: 'pay', slip: s })}><i className="bi bi-bank"></i></Button>}
                      {s.paid && office && <Button size="sm" variant="outline-danger" className="me-2" title={t('Take the payment back')} aria-label={t('Take the payment back')} onClick={() => setOpen({ kind: 'back', slip: s })}><i className="bi bi-arrow-counterclockwise"></i></Button>}
                      {(s.salary || s.paid) && <Button size="sm" variant="outline-primary" onClick={() => navigate(`/payroll/${s.month}/${s.teacherId}`)}>{t('Payslip')}</Button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </ListTable>
        )}
      </Card>
      {open?.kind === 'pay' && <PayDialog slip={open.slip} onHide={() => setOpen(null)} onSaved={() => saved(t('Saved.'))} />}
      {open?.kind === 'items' && <ItemsDialog slip={open.slip} onHide={() => setOpen(null)} onSaved={() => saved(t('Saved.'))} />}
      {paying && <PaidDialog month={month} slips={selected} onHide={() => setPaying(false)} onSaved={() => saved(t('Payment saved.'))} onProofFailed={setProofError} />}
      <ConfirmDialog show={open?.kind === 'back'} title={t('Take back the payment to {name}?', { name: open?.slip.teacherName || '' })} confirm={t('Take the payment back')} onHide={() => setOpen(null)} onConfirm={() => open && takeBack(open.slip)}>
        {t('For a payment that was recorded by mistake. The payslip disappears for the teacher until it is paid again.')}
      </ConfirmDialog>
    </Page>
  );
};
