import React from 'react';
import { Button } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/Page';
import { PaymentProof } from '../components/PayAccount';
import { PayslipPaper } from '../components/PayslipPaper';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { payrollService } from '../services/payrollService';

/** One payslip, for the office to look at and print. */
export const PayslipPage: React.FC = () => {
  const { month = '', teacherId = '' } = useParams();
  const { t } = useLang();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(() => payrollService.one(month, teacherId), [month, teacherId]);
  return (
    <Page
      title={t('Payslip')}
      actions={
        <>
          <Button variant="outline-secondary" onClick={() => navigate(`/payroll?month=${month}`)}>{t('Back')}</Button>
          <Button disabled={!data} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
        </>
      }
      error={error}
      loading={loading && !data}
    >
      {data && <><PayslipPaper slip={data} /><PaymentProof slip={data} onSaved={reload} /></>}
    </Page>
  );
};
