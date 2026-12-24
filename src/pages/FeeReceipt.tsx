import React from 'react';
import { Button, Card, Col, Row, Table } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/Page';
import { StatusBadge } from '../components/StatusBadge';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { resolveUrl } from '../services/api';
import { feeService } from '../services/feeService';
import { studentService } from '../services/studentService';
import { formatDate, fullName, readable } from '../utils/format';

export const FeeReceipt: React.FC = () => {
  const { id = '' } = useParams();
  const { t } = useLang();
  const { school, rules, money } = useSchool();
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(async () => {
    const fee = await feeService.getById(id);
    return { fee, student: await studentService.getStudentById(fee.studentId) };
  }, [id]);
  const fee = data?.fee;
  const student = data?.student;
  const a = school?.address;
  const items = fee?.feeItems?.length ? fee.feeItems : fee ? [{ itemName: fee.feeDescription || t(readable(fee.feeType)), itemAmount: fee.amount }] : [];
  // The amounts include the tax; it is only shown separately
  const tax = fee && rules?.gstin && rules.gstRate ? fee.netAmount - fee.netAmount / (1 + rules.gstRate) : 0;

  return (
    <Page
      title={<span className="d-print-none">{t('Receipt')}</span>}
      actions={
        <>
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>
          <Button onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
        </>
      }
      error={error}
      loading={loading}
    >
      {fee && student && (
        <Card className="border-0 shadow-sm" style={{ maxWidth: 800 }}>
          <Card.Body className="p-4">
            <div className="d-flex align-items-center gap-3 border-bottom pb-3 mb-3">
              {school?.logo && <img src={resolveUrl(school.logo)} alt="" height={64} />}
              <div className="flex-grow-1">
                <h4 className="mb-0">{school?.name}</h4>
                <div className="small text-muted">{[a?.street, a?.city, a?.state, a?.zipCode, a?.country].filter(Boolean).join(', ')}</div>
                <div className="small text-muted">{[school?.contactInfo?.phone, school?.contactInfo?.email].filter(Boolean).join(' • ')}</div>
                {rules?.gstin && <div className="small text-muted">{t('Tax number')}: {rules.gstin}</div>}
              </div>
              <h5 className="mb-0 text-uppercase">{t('Fee receipt')}</h5>
            </div>
            <Row className="mb-3">
              <Col xs={7}>
                <div><strong>{fullName(student)}</strong></div>
                <div>{t('Class')}: {student.className || '-'}</div>
                <div>{t('Admission number')}: {student.admissionNumber}</div>
              </Col>
              <Col xs={5} className="text-end">
                <div>{t('Receipt number')}: <strong>{fee.receiptNumber || '-'}</strong></div>
                <div>{t('Date')}: {formatDate(fee.paidDate || fee.payments[fee.payments.length - 1]?.date)}</div>
                <div>{[fee.term, fee.academicYear].filter(Boolean).join(' • ')}</div>
              </Col>
            </Row>
            <Table bordered>
              <thead><tr><th>{t('Description')}</th><th className="text-end">{t('Amount')}</th></tr></thead>
              <tbody>
                {items.map((i, n) => <tr key={n}><td>{i.itemName}</td><td className="text-end">{money(i.itemAmount)}</td></tr>)}
                {!!fee.discountAmount && <tr><td>{t('Discount')}</td><td className="text-end">- {money(fee.discountAmount)}</td></tr>}
                <tr><th>{t('Total')}</th><th className="text-end">{money(fee.netAmount)}</th></tr>
                {tax > 0 && <tr><td>{t('Includes tax of {rate}%', { rate: Math.round((rules?.gstRate || 0) * 10000) / 100 })}</td><td className="text-end">{money(tax)}</td></tr>}
              </tbody>
            </Table>
            {fee.payments.length > 0 && (
              <Table size="sm">
                <thead><tr><th>{t('Payment')}</th><th>{t('Method')}</th><th>{t('Reference')}</th><th>{t('Receipt number')}</th><th className="text-end">{t('Amount')}</th></tr></thead>
                <tbody>
                  {fee.payments.map((p, n) => (
                    <tr key={n}>
                      <td>{formatDate(p.date)}</td><td>{t(readable(p.method))}</td><td>{p.transactionId || '-'}</td><td>{p.receiptNumber || '-'}</td>
                      <td className="text-end">{money(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            <div className="d-flex justify-content-between align-items-end mt-4">
              <div>
                <div>{t('Paid')}: <strong>{money(fee.paidAmount)}</strong></div>
                <div>{t('Balance')}: <strong>{money(fee.balance)}</strong></div>
                <StatusBadge status={fee.status} />
              </div>
              <div className="text-center" style={{ minWidth: 200 }}>
                {rules?.principalSignatureUrl && <img src={resolveUrl(rules.principalSignatureUrl)} alt="" height={48} />}
                <div className="border-top pt-1">{rules?.principalName || t('Signature')}</div>
              </div>
            </div>
          </Card.Body>
        </Card>
      )}
    </Page>
  );
};
