import React, { useState } from 'react';
import { Button, Card, Form } from 'react-bootstrap';
import { Empty, Page } from '../components/Page';
import { PaymentProof } from '../components/PayAccount';
import { PayslipPaper } from '../components/PayslipPaper';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { payrollService } from '../services/payrollService';
import { formatMonth } from '../utils/format';

/** The payslips of the signed-in teacher. */
export const TeacherSalary: React.FC = () => {
  const { t } = useLang();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState('');
  const { data, loading, error } = useLoad(payrollService.mine, []);
  const slip = data?.find((p) => p.month === chosen) || data?.[0];
  return (
    <Page
      title={t('My salary')}
      actions={
        <>
          <Button variant="outline-primary" onClick={() => navigate('/profile#salary-account')}><i className="bi bi-bank me-2"></i>{t('Salary account')}</Button>
          {slip && <>
          <Form.Select className="w-auto" aria-label={t('Month')} value={slip.month} onChange={(e) => setChosen(e.target.value)}>
            {data?.map((p) => <option key={p.month} value={p.month}>{formatMonth(p.month)}</option>)}
          </Form.Select>
          <Button onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
          </>}
        </>
      }
      error={error}
      loading={loading}
    >
      {slip ? <><PayslipPaper slip={slip} /><PaymentProof slip={slip} mine /></> : data && (
        <Card className="border-0 shadow-sm"><Empty icon="bi-wallet2">{t('No payslips yet. One appears here as soon as the school has paid a salary.')}</Empty></Card>
      )}
    </Page>
  );
};
