import React, { useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FeeParts } from '../components/FeeParts';
import { FeeTabs } from '../components/FeeTabs';
import { Empty, Page, StatCard } from '../components/Page';
import { Pager } from '../components/Pager';
import { PaymentDialog } from '../components/PaymentDialog';
import { ReasonDialog } from '../components/ReasonDialog';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { facilityService } from '../services/facilityService';
import { feeService } from '../services/feeService';
import { Fee } from '../types';
import { classLabel, formatDate, readable } from '../utils/format';

const STATUSES = ['PENDING', 'PARTIAL', 'OVERDUE', 'PAID', 'WAIVED'];
const PAGE_SIZE = 50;

export const FeeList: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { money, rules } = useSchool();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const collects = office || hasRole('ACCOUNTANT');
  const withFacilities = collects && !!rules && (rules.hostelEnabled || rules.transportEnabled);
  const [status, setStatus] = useState('');
  const [classId, setClassId] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [paying, setPaying] = useState<Fee | null>(null);
  const [deleting, setDeleting] = useState<Fee | null>(null);
  const [waiving, setWaiving] = useState<Fee | null>(null);
  const [message, setMessage] = useState('');
  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [fees, classes, missing] = await Promise.all([feeService.list(), feeService.classes(), withFacilities ? facilityService.missingFees() : 0]);
    return { fees: fees.sort((a, b) => (b.dueDate || '').localeCompare(a.dueDate || '')), classes, missing };
  }, [user?.schoolId, withFacilities]);

  const q = search.trim().toLowerCase();
  const fees = (data?.fees || [])
    .filter((f) => !status || f.status === status)
    .filter((f) => !classId || f.classId === classId)
    .filter((f) => !q || `${f.studentName || ''} ${f.receiptNumber || ''} ${f.feeDescription || ''}`.toLowerCase().includes(q));
  const counted = fees.filter((f) => f.status !== 'WAIVED');
  const sum = (value: (f: Fee) => number) => counted.reduce((total, f) => total + value(f), 0);
  const filter = (set: (v: string) => void) => (e: React.ChangeEvent<any>) => { set(e.target.value); setPage(0); };

  // A receipt for several fees is one question
  const asked = (data?.fees || []).flatMap((fee) => fee.payments.filter((p) => p.cancelAskedOn && !p.cancelledOn).map((payment) => ({ fee, payment })))
    .filter((a, i, all) => !a.payment.receiptNumber || all.findIndex((b) => b.payment.receiptNumber === a.payment.receiptNumber) === i);

  const [adding, setAdding] = useState(false);
  const addMissing = async () => {
    setAdding(true);
    try {
      setMessage(t('{count} fees were added.', { count: await facilityService.createMissingFees() }));
      reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setAdding(false);
    }
  };

  const waive = async (reason: string) => {
    if (!waiving) return;
    setWaiving(null);
    try {
      await feeService.waiveFine(waiving.id, reason);
      setMessage(t('The late fine was waived.'));
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setDeleting(null);
    try {
      await feeService.remove(deleting.id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('nav.fees')}
      actions={collects && <Button onClick={() => navigate('/fees/new')}><i className="bi bi-plus-lg me-2"></i>{t('New fee')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading && !data}
    >
      <FeeTabs />
      {!!data?.missing && (
        <Alert variant="info" className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span>{t('{count} students in the hostel or on the transport have no fee for {year} yet.', { count: data.missing, year: rules?.academicYear || '' })}</span>
          <Button size="sm" disabled={adding} onClick={addMissing}>{t('Add these fees')}</Button>
        </Alert>
      )}
      {collects && asked.length > 0 && (
        <Alert variant="warning">
          {t(office ? 'You are asked to cancel these payments. Open one to decide.' : 'The school admin has been asked to cancel these payments.')}
          {asked.map(({ fee, payment }) => (
            <div key={`${fee.id} ${payment.receiptNumber}`}>
              <Link to={`/fees/${fee.id}/receipt`}>{[payment.receiptNumber, fee.studentName].filter(Boolean).join(' • ')}</Link>: {payment.cancelAskReason}
            </div>
          ))}
        </Alert>
      )}
      <Row className="g-3 mb-3">
        <Col xs={6} md={4}><StatCard label={t('Total')} value={money(sum((f) => f.netAmount))} icon="bi-receipt" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Paid')} value={money(sum((f) => f.paidAmount || 0))} icon="bi-check-circle" color="success" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Still open')} value={money(sum((f) => f.balance))} icon="bi-hourglass" color="warning" /></Col>
      </Row>
      <Row className="g-2 mb-3">
        <Col md={6}><Form.Control type="search" aria-label={t('Search')} placeholder={t('Student or receipt number')} value={search} onChange={filter(setSearch)} /></Col>
        <Col md={3}>
          <Form.Select aria-label={t('Class')} value={classId} onChange={filter(setClassId)}>
            <option value="">{t('All classes')}</option>
            {data?.classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Form.Select aria-label={t('Status')} value={status} onChange={filter(setStatus)}>
            <option value="">{t('All')}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(readable(s))}</option>)}
          </Form.Select>
        </Col>
      </Row>
      <Card className="border-0 shadow-sm">
        {fees.length === 0 ? <Empty icon="bi-cash-coin">{t('No fees')}</Empty> : (
          <>
            <ListTable>
              <thead><tr><th>{t('Student')}</th><th>{t('Fee')}</th><th>{t('Due date')}</th><th className="text-end">{t('Amount')}</th><th className="text-end">{t('Balance')}</th><th>{t('Status')}</th><th></th></tr></thead>
              <tbody>
                {fees.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((f) => (
                  <tr key={f.id}>
                    <td><Link className="text-reset fw-bold" to={`/fees/student/${f.studentId}`}>{f.studentName || '-'}</Link><div className="small text-muted">{f.className}</div></td>
                    <td>{f.feeDescription || t(readable(f.feeType))}<div className="small text-muted">{[f.term, f.academicYear].filter(Boolean).join(' • ')}</div><FeeParts fee={f} /></td>
                    <td>{formatDate(f.dueDate)}</td>
                    <td className="text-end">{money(f.netAmount)}{!!f.discountAmount && <div className="small text-muted">{t('Discount')}: {money(f.discountAmount)}</div>}</td>
                    <td className="text-end">
                      {money(f.balance)}
                      {f.lateFine > 0 && <div className="small text-danger text-nowrap">+ {t('Late fine')} {money(f.lateFine)}</div>}
                      {f.lateFine > 0 && office && <Button size="sm" variant="link" className="p-0 small" onClick={() => setWaiving(f)}>{t('Waive the fine')}</Button>}
                    </td>
                    <td><StatusBadge status={f.status} /></td>
                    <td className="text-end text-nowrap">
                      {collects && (f.balance > 0 || f.lateFine > 0) && f.status !== 'WAIVED' && <Button size="sm" variant="success" className="me-2" onClick={() => setPaying(f)}>{t('Payment received')}</Button>}
                      {(!!f.paidAmount || f.payments.length > 0) && <Button size="sm" variant="outline-primary" className="me-2" onClick={() => navigate(`/fees/${f.id}/receipt`)}>{t('Receipt')}</Button>}
                      {office && <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => navigate(`/fees/${f.id}/edit`)}><i className="bi bi-pencil"></i></Button>}
                      {office && !f.paidAmount && f.payments.length === 0 && <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(f)}><i className="bi bi-trash"></i></Button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </ListTable>
            <Pager page={page} pages={Math.ceil(fees.length / PAGE_SIZE)} onChange={setPage} />
          </>
        )}
      </Card>
      <PaymentDialog fee={paying} onHide={() => setPaying(null)} onPaid={() => { setPaying(null); setMessage(t('Payment saved.')); reload(); }} />
      <ReasonDialog show={!!waiving} title={t('Waive the late fine?')} confirm={t('Waive the fine')} onHide={() => setWaiving(null)} onConfirm={waive}>
        <p>{waiving?.studentName} • {money(waiving?.lateFine)}. {rules?.lateFine?.per !== 'ONCE' && !!waiving?.balance && t('While the fee is not paid, a new fine goes on from today.')}</p>
      </ReasonDialog>
      <ConfirmDialog show={!!deleting} title={t('Delete this fee?')} confirm={t('Delete')} onHide={() => setDeleting(null)} onConfirm={remove}>
        {deleting?.studentName} • {money(deleting?.netAmount)}. {t('This cannot be undone.')}
      </ConfirmDialog>
    </Page>
  );
};
