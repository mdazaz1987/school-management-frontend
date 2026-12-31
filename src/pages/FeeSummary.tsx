import React, { useState } from 'react';
import { Button, Col, Form, Row, Table } from 'react-bootstrap';
import { FeeTabs } from '../components/FeeTabs';
import { Empty, Page, StatCard } from '../components/Page';
import { Paper } from '../components/Paper';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { feeService } from '../services/feeService';
import { yearMonths } from '../utils/attendanceYear';
import { FeeGroup, groupFees, moneyIn, sumOf } from '../utils/feeAccounts';
import { classLabel, formatMonth, readable } from '../utils/format';

/** The fees of a school year at a glance: what came in, and what is open of each kind of fee and in each class. */
export const FeeSummary: React.FC = () => {
  const { t } = useLang();
  const { money, rules, today } = useSchool();
  const [picked, setPicked] = useState('');
  const { data, loading, error } = useLoad(async () => {
    const [fees, classes] = await Promise.all([feeService.list(), feeService.classes()]);
    return { fees, classes };
  }, []);

  const all = data?.fees || [];
  const year = picked || rules?.academicYear || '';
  const years = Array.from(new Set([...all.map((f) => f.academicYear), rules?.academicYear || ''].filter(Boolean))).sort().reverse();
  const fees = all.filter((f) => f.academicYear === year);
  const start = rules?.academicYearStartMonth || 4;
  const firstYear = /^\d{4}/.exec(year)?.[0];
  // Money of these months, whichever year the fee is from
  const months = yearMonths(start, picked && firstYear ? `${firstYear}-${String(start).padStart(2, '0')}-01` : today);
  const income = moneyIn(all);
  const cameIn = (from: string) => sumOf(income.filter((p) => p.date.startsWith(from)), (p) => p.amount);
  const ofYear = income.filter((p) => months.includes(p.date.slice(0, 7)));
  const order = rules?.paymentMethods || [];
  const place = (m: string) => (order.indexOf(m) + order.length + 1) % (order.length + 1);
  const methods = Array.from(new Set(ofYear.map((p) => p.method))).sort((a, b) => place(a) - place(b));
  const classes = (data?.classes || []).map(classLabel);
  const classPlace = (name: string) => (classes.indexOf(name) + classes.length + 1) % (classes.length + 1);

  const table = (title: string, groups: FeeGroup[]) => (
    <>
      <h6 className="mt-4">{t(title)}</h6>
      <Table bordered responsive size="sm" className="small">
        <thead><tr><th></th><th className="text-end">{t('Fee amount')}</th><th className="text-end">{t('Money received')}</th><th className="text-end">{t('Still open')}</th><th className="text-end">{t('Late already')}</th></tr></thead>
        <tbody>
          {groups.map((g) => <tr key={g.name}><td>{g.name}</td>{[g.charged, g.received, g.open, g.late].map((a, i) => <td key={i} className="text-end">{money(a)}</td>)}</tr>)}
          <tr><th>{t('Total')}</th>{(['charged', 'received', 'open', 'late'] as const).map((k) => <th key={k} className="text-end">{money(sumOf(groups, (g) => g[k]))}</th>)}</tr>
        </tbody>
      </Table>
    </>
  );

  return (
    <Page
      title={t('Fee summary')}
      actions={<Button disabled={!data} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>}
      error={error}
      loading={loading && !data}
    >
      <FeeTabs />
      <Row className="g-3 mb-3 d-print-none">
        <Col xs={6} md={4}><StatCard label={t('Received today')} value={money(cameIn(today))} icon="bi-cash-coin" color="success" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Received this month')} value={money(cameIn(today.slice(0, 7)))} icon="bi-calendar-month" color="success" /></Col>
        <Col xs={6} md={4}><StatCard label={t('Late already')} value={money(sumOf(groupFees(all, () => '', today), (g) => g.late))} icon="bi-exclamation-circle" color="danger" /></Col>
      </Row>
      {years.length > 1 && (
        <Form.Select className="mb-3 d-print-none" aria-label={t('Academic year')} style={{ maxWidth: 220 }} value={year} onChange={(e) => setPicked(e.target.value)}>
          {years.map((y) => <option key={y}>{y}</option>)}
        </Form.Select>
      )}
      {data && (
        <Paper title={<>{t('Fee summary')}<div className="small">{year}</div></>} signatures={[t('Cashier / Manager')]}>
          {fees.length === 0 && ofYear.length === 0 ? <Empty icon="bi-cash-coin">{t('No fees')}</Empty> : (
            <>
              <h6>{t('Received month by month')}</h6>
              <Table bordered responsive size="sm" className="small">
                <thead><tr><th>{t('Month')}</th>{methods.map((m) => <th key={m} className="text-end">{m ? t(readable(m)) : t('Not known')}</th>)}<th className="text-end">{t('Total')}</th></tr></thead>
                <tbody>
                  {months.filter((m) => m <= today.slice(0, 7)).map((m) => {
                    const of = ofYear.filter((p) => p.date.startsWith(m));
                    return <tr key={m}><td>{formatMonth(m)}</td>{methods.map((x) => <td key={x} className="text-end">{money(sumOf(of.filter((p) => p.method === x), (p) => p.amount))}</td>)}<td className="text-end">{money(sumOf(of, (p) => p.amount))}</td></tr>;
                  })}
                  <tr><th>{t('Total')}</th>{methods.map((x) => <th key={x} className="text-end">{money(sumOf(ofYear.filter((p) => p.method === x), (p) => p.amount))}</th>)}<th className="text-end">{money(sumOf(ofYear, (p) => p.amount))}</th></tr>
                </tbody>
              </Table>
              {fees.length > 0 && (
                <>
                  {table('By kind of fee', groupFees(fees, (f) => t(readable(f.feeType)), today).sort((a, b) => b.charged - a.charged))}
                  {table('Class by class', groupFees(fees, (f) => f.className || t('No class'), today).sort((a, b) => classPlace(a.name) - classPlace(b.name) || a.name.localeCompare(b.name)))}
                  <p className="small text-muted mb-0">{t('Late fines are in the money received month by month, not in the two tables below it.')}</p>
                </>
              )}
            </>
          )}
        </Paper>
      )}
    </Page>
  );
};
