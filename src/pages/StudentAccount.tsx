import React, { useState } from 'react';
import { Alert, Button, Col, Row, Table } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FeeParts } from '../components/FeeParts';
import { FeeTabs } from '../components/FeeTabs';
import { Empty, Page, StatCard } from '../components/Page';
import { Paper } from '../components/Paper';
import { PaymentDialog } from '../components/PaymentDialog';
import { StudentPaymentDialog } from '../components/StudentPaymentDialog';
import { StudentPicker } from '../components/StudentPicker';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { feeService } from '../services/feeService';
import { Fee } from '../types';
import { dueUpTo, paymentsOf, sumOf } from '../utils/feeAccounts';
import { formatDate, fullName, readable } from '../utils/format';

const searchStudents = (query: string) => feeService.students({ query });

/** Everything about the fees of one student: take one sum for all of it, print the account, go to the brothers and sisters. */
export const StudentAccount: React.FC = () => {
  const { id = '' } = useParams();
  const { t } = useLang();
  const { money, today } = useSchool();
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const collects = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'ACCOUNTANT');
  const [paying, setPaying] = useState(false);
  const [payingOne, setPayingOne] = useState<Fee | null>(null);
  const { data, loading, error } = useLoad(async () => {
    if (!id) return null;
    const [family, fees] = await Promise.all([feeService.family(id), feeService.listByStudent(id)]);
    return { family, fees: fees.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')) };
  }, [id]);

  // While another student loads, the old one is not shown under the new name
  const account = data && data.family.student.id === id ? data : null;
  const fees = account?.fees || [];
  const counted = fees.filter((f) => f.status !== 'WAIVED');
  const fine = sumOf(counted, (f) => f.lateFine);
  const open = sumOf(counted, (f) => f.balance) + fine;
  const due = sumOf(counted, (f) => dueUpTo(f, today)) + fine;
  const payments = fees.flatMap((fee) => paymentsOf(fee).filter((p) => !p.cancelledOn).map((payment) => ({ fee, payment })))
    .sort((a, b) => (a.payment.date || '').localeCompare(b.payment.date || '') || (a.payment.receiptNumber || '').localeCompare(b.payment.receiptNumber || ''));
  const nameOf = (f: Fee) => f.feeDescription || t(readable(f.feeType));
  const receipt = (f: Fee) => navigate(`/fees/${f.id}/receipt`);

  return (
    <Page
      title={t('Fees of one student')}
      actions={account && (
        <>
          <Button variant="outline-primary" onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
          {collects && open > 0 && <Button variant="success" onClick={() => setPaying(true)}><i className="bi bi-cash-coin me-2"></i>{t('Payment received')}</Button>}
        </>
      )}
      error={error}
      loading={loading && !!id && !account}
    >
      <FeeTabs />
      <div className="mb-3 d-print-none" style={{ maxWidth: 560 }}>
        <StudentPicker key={id} value={account?.family.student || null} onChange={(s) => navigate(s ? `/fees/student/${s.id}` : '/fees/student')} search={searchStudents} />
      </div>
      {account && (
        <>
          <Row className="g-3 mb-3 d-print-none">
            <Col xs={6} md={4}><StatCard label={t('Due up to today')} value={<>{money(due)}{fine > 0 && <div className="small text-danger fs-6 fw-normal">{t('Late fine in it')}: {money(fine)}</div>}</>} icon="bi-exclamation-circle" color={due > 0 ? 'danger' : 'success'} /></Col>
            <Col xs={6} md={4}><StatCard label={t('Due later')} value={money(open - due)} icon="bi-hourglass" color="warning" /></Col>
            <Col xs={6} md={4}><StatCard label={t('Paid')} value={money(sumOf(fees, (f) => f.paidAmount || 0))} icon="bi-check-circle" color="success" /></Col>
          </Row>
          {account.family.siblings.length > 0 && (
            <Alert variant="light" className="border d-print-none">
              <strong>{t('Brothers and sisters')}: </strong>
              {account.family.siblings.map((s) => (
                <Link key={s.student.id} to={`/fees/student/${s.student.id}`} className="me-3 d-inline-block">
                  {fullName(s.student)}{s.student.className && ` (${s.student.className})`}: {s.owed > 0 ? `${money(s.owed)} ${t('open')}` : t('nothing open')}
                </Link>
              ))}
            </Alert>
          )}
          <Paper title={<>{t('Fee account')}<div className="small">{formatDate(today)}</div></>} signatures={[t('Cashier / Manager')]}>
            <p>
              <strong>{fullName(account.family.student)}</strong> • {[account.family.student.className, account.family.student.admissionNumber && `${t('Admission number')} ${account.family.student.admissionNumber}`, account.family.left && t('Left the school')].filter(Boolean).join(' • ')}
              {(account.family.parentName || account.family.phone) && <><br />{t('Parent')}: {account.family.parentName} {account.family.phone && <a className="text-reset" href={`tel:${account.family.phone}`}>{account.family.phone}</a>}</>}
            </p>
            {fees.length === 0 ? <Empty icon="bi-cash-coin">{t('No fees')}</Empty> : (
              <Table bordered responsive size="sm" className="small align-middle">
                <thead><tr><th>{t('Fee')}</th><th>{t('Due date')}</th><th className="text-end">{t('Amount')}</th><th className="text-end">{t('Paid')}</th><th className="text-end">{t('Balance')}</th>{collects && <th className="d-print-none"></th>}</tr></thead>
                <tbody>
                  {fees.map((f) => (
                    <tr key={f.id}>
                      <td>{nameOf(f)}<div className="text-muted">{[f.term, f.academicYear, f.status === 'WAIVED' && t('Waived')].filter(Boolean).join(' • ')}</div><FeeParts fee={f} /></td>
                      <td className="text-nowrap">{formatDate(f.dueDate)}</td>
                      <td className="text-end">{money(f.netAmount)}{!!f.discountAmount && <div className="text-muted">{t('Discount')} {money(f.discountAmount)}</div>}</td>
                      <td className="text-end">{money(f.paidAmount)}</td>
                      <td className="text-end">{money(f.balance)}{f.lateFine > 0 && <div className="text-danger text-nowrap">+ {t('Late fine')} {money(f.lateFine)}</div>}</td>
                      {collects && <td className="d-print-none text-end">{f.balance + f.lateFine > 0 && f.status !== 'WAIVED' && <Button size="sm" variant="outline-success" onClick={() => setPayingOne(f)}>{t('Payment received')}</Button>}</td>}
                    </tr>
                  ))}
                  <tr>
                    <th colSpan={2}>{t('Total')}</th><th className="text-end">{money(sumOf(counted, (f) => f.netAmount))}</th><th className="text-end">{money(sumOf(counted, (f) => f.paidAmount || 0))}</th>
                    <th className="text-end">{money(open)}</th>{collects && <th className="d-print-none"></th>}
                  </tr>
                </tbody>
              </Table>
            )}
            {payments.length > 0 && (
              <>
                <h6 className="mt-4">{t('Payments')}</h6>
                <Table bordered responsive size="sm" className="small align-middle">
                  <thead><tr><th>{t('Date')}</th><th>{t('Receipt number')}</th><th>{t('Fee')}</th><th>{t('Method')}</th><th className="text-end">{t('Amount')}</th></tr></thead>
                  <tbody>
                    {payments.map(({ fee, payment: p }, i) => (
                      <tr key={i}>
                        <td className="text-nowrap">{formatDate(p.date)}</td>
                        <td><Link className="text-reset" to={`/fees/${fee.id}/receipt`}>{p.receiptNumber || t('Receipt')}</Link></td>
                        <td>{nameOf(fee)}</td>
                        <td>{p.method ? t(readable(p.method)) : '-'}{p.transactionId && <div className="text-muted text-break">{p.transactionId}</div>}</td>
                        <td className="text-end">{money(p.amount + (p.fine || 0))}{!!p.fine && <div className="text-muted">{t('Late fine')} {money(p.fine)}</div>}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </>
            )}
          </Paper>
          <StudentPaymentDialog show={paying} student={account.family.student} fees={counted} onHide={() => setPaying(false)} onPaid={(paid) => receipt(paid[0])} />
          <PaymentDialog fee={payingOne} onHide={() => setPayingOne(null)} onPaid={receipt} />
        </>
      )}
    </Page>
  );
};
