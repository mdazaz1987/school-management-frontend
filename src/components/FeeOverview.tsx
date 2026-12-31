import React from 'react';
import { Alert, Card, Col, Form, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ListTable } from './ListTable';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { feeService } from '../services/feeService';
import { formatDate, readable } from '../utils/format';
import { ruleText } from '../utils/lateFine';
import { FeeParts } from './FeeParts';
import { Empty, Loading, StatCard } from './Page';
import { StatusBadge } from './StatusBadge';

/** Fees of one student: what is open, how to pay and the receipts. Used by the student and by the parents. */
export const FeeOverview: React.FC<{ studentId: string }> = ({ studentId }) => {
  const { t } = useLang();
  const { money, rules, today } = useSchool();
  const [year, setYear] = React.useState('');
  const { data, loading, error } = useLoad(() => feeService.listByStudent(studentId), [studentId]);

  if (loading) return <Loading />;
  if (error) return <Alert variant="danger">{error}</Alert>;
  const all = data || [];
  const years = Array.from(new Set(all.map((f) => f.academicYear).filter(Boolean))).sort().reverse();
  const fees = all.filter((f) => !year || f.academicYear === year);
  const due = fees.filter((f) => f.status !== 'WAIVED').reduce((sum, f) => sum + f.balance + f.lateFine, 0);
  // What is asked for now: a fee in parts or months is not due as a whole
  const month = today.slice(0, 7);
  const now = fees.filter((f) => f.status !== 'WAIVED').reduce((sum, f) => sum + f.lateFine
    + f.instalments.filter((p) => !p.dueDate || p.dueDate.slice(0, 7) <= month).reduce((open, p) => open + Math.max(0, p.amount - p.paid), 0), 0);
  const later = due - now > 0.004;
  const paid = fees.reduce((sum, f) => sum + (f.paidAmount || 0), 0);

  return (
    <>
      <Row className="g-3 mb-4">
        <Col xs={6} md={4}><StatCard label={t(later ? 'To pay this month' : 'Still to pay')} value={<>{money(now)}{later && <div className="small text-muted fs-6 fw-normal">{t('Due later')}: {money(due - now)}</div>}</>} icon="bi-exclamation-circle" color={now > 0 ? 'danger' : 'success'} /></Col>
        <Col xs={6} md={4}><StatCard label={t('Paid')} value={money(paid)} icon="bi-check-circle" color="success" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Overdue')} value={fees.filter((f) => f.status === 'OVERDUE').length} icon="bi-clock" color="warning" /></Col>
      </Row>
      {due > 0 && (
        <Alert variant="info">
          <strong>{t('How to pay')}</strong>
          <div style={{ whiteSpace: 'pre-wrap' }}>{rules?.paymentInstructions || t('Pay at the school office. The receipt appears here afterwards.')}</div>
          {rules?.lateFine?.enabled && <div className="mt-2"><strong>{t('Late fine')}:</strong> {ruleText(t, money, rules.lateFine)}</div>}
        </Alert>
      )}
      <Card className="border-0 shadow-sm">
        {years.length > 1 && (
          <Card.Header className="bg-white">
            <Form.Select aria-label={t('Academic year')} style={{ maxWidth: 220 }} value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">{t('All years')}</option>
              {years.map((y) => <option key={y}>{y}</option>)}
            </Form.Select>
          </Card.Header>
        )}
        {fees.length === 0 ? (
          <Empty icon="bi-cash-coin">{t('No fees')}</Empty>
        ) : (
          <ListTable>
            <thead>
              <tr>
                <th>{t('Fee')}</th><th>{t('Due date')}</th><th className="text-end">{t('Amount')}</th><th className="text-end">{t('Paid')}</th>
                <th className="text-end">{t('Balance')}</th><th>{t('Status')}</th><th></th>
              </tr>
            </thead>
            <tbody>
              {fees.map((f) => (
                <tr key={f.id}>
                  <td>
                    <strong>{f.feeDescription || t(readable(f.feeType))}</strong>
                    <div className="small text-muted">{[f.term, f.academicYear].filter(Boolean).join(' • ')}</div>
                    <FeeParts fee={f} />
                  </td>
                  <td>{formatDate(f.dueDate)}</td>
                  <td className="text-end">
                    {money(f.netAmount)}
                    {!!f.discountAmount && <div className="small text-success">{t('Discount')} {money(f.discountAmount)}</div>}
                  </td>
                  <td className="text-end">{money(f.paidAmount)}</td>
                  <td className="text-end">{money(f.status === 'WAIVED' ? 0 : f.balance)}{f.lateFine > 0 && <div className="small text-danger text-nowrap">+ {t('Late fine')} {money(f.lateFine)}</div>}</td>
                  <td><StatusBadge status={f.status} /></td>
                  <td className="text-end">{((f.paidAmount || 0) > 0 || f.payments.length > 0) && <Link to={`/fees/${f.id}/receipt`}>{t('Receipt')}</Link>}</td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
    </>
  );
};
