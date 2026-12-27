import React, { useState } from 'react';
import { Button, Col, Form, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FeeTabs } from '../components/FeeTabs';
import { Empty, Page } from '../components/Page';
import { Paper } from '../components/Paper';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { feeAccountsService, Received } from '../services/feeAccountsService';
import { byPersonAndMethod, received, saveForExcel, sumOf } from '../utils/feeAccounts';
import { formatDate, readable } from '../utils/format';

/** The money that came in on a day, or over several: cash and UPI apart, and who took it. */
export const FeeCollection: React.FC = () => {
  const { t } = useLang();
  const { money, rules, today } = useSchool();
  const [days, setDays] = useState<{ from?: string; to?: string }>({});
  const [person, setPerson] = useState('');
  const [method, setMethod] = useState('');
  const from = days.from || today;
  const to = days.to || (from > today ? from : today);
  const { data, loading, error } = useLoad(() => feeAccountsService.collection(from, to), [from, to]);

  const everybody = byPersonAndMethod([...(data?.payments || []), ...(data?.cancelled || [])], []).people;
  const chosen = everybody.some((p) => p.id === person) ? person : '';
  const usedMethods = byPersonAndMethod(data?.payments || [], rules?.paymentMethods || []).methods;
  const way = usedMethods.includes(method) ? method : '';
  const own = (all: Received[] = []) => all.filter((p) => (!chosen || p.receivedBy === chosen) && (!way || p.method === way));
  const payments = own(data?.payments);
  const cancelled = own(data?.cancelled);
  const sheet = byPersonAndMethod(payments, rules?.paymentMethods || []);
  const methodName = (m: string) => (m ? t(readable(m)) : t('Not known'));
  const fines = sumOf(payments, (p) => p.fine);
  const oneDay = from === to;
  // One receipt can be for several fees
  const count = new Set(payments.map((p, i) => p.receiptNumber || i)).size;
  const download = () => saveForExcel([
    [t('Receipt number'), t('Date'), t('Student'), t('Class'), t('Fee'), t('Method'), t('Reference'), t('Received by'), t('Amount'), t('Late fine'), t('Total')],
    ...payments.map((p) => [p.receiptNumber, p.date, p.studentName, p.className, p.fee, methodName(p.method || ''), p.transactionId, p.receivedByName, p.amount, p.fine, sumOf([p], received)]),
  ], `fees-received-${oneDay ? from : `${from}-to-${to}`}`);
  const receipt = (p: Received) => <Link to={`/fees/${p.feeId}/receipt`} className="text-reset">{p.receiptNumber || t('Receipt')}</Link>;

  return (
    <Page
      title={t('Daily collection')}
      actions={
        <>
          <Button variant="outline-primary" disabled={!payments.length} onClick={download}><i className="bi bi-file-earmark-spreadsheet me-2"></i>{t('For Excel')}</Button>
          <Button disabled={!data} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
        </>
      }
      error={error}
      loading={loading && !data}
    >
      <FeeTabs />
      <Row className="g-2 mb-3 align-items-end d-print-none">
        <Col xs={6} md={3}><Form.Group controlId="from"><Form.Label>{t('From')}</Form.Label><Form.Control type="date" max={today} value={from} onChange={(e) => e.target.value && setDays({ from: e.target.value, to: e.target.value > to || oneDay ? e.target.value : to })} /></Form.Group></Col>
        <Col xs={6} md={3}><Form.Group controlId="to"><Form.Label>{t('To')}</Form.Label><Form.Control type="date" min={from} max={today} value={to} onChange={(e) => e.target.value && setDays({ from, to: e.target.value })} /></Form.Group></Col>
        {everybody.length > 1 && (
          <Col md={3}>
            <Form.Group controlId="person">
              <Form.Label>{t('Received by')}</Form.Label>
              <Form.Select value={chosen} onChange={(e) => setPerson(e.target.value)}>
                <option value="">{t('Everybody')}</option>
                {everybody.filter((p) => p.id).map((p) => <option key={p.id} value={p.id}>{p.name || t('Not known')}</option>)}
              </Form.Select>
            </Form.Group>
          </Col>
        )}
        {usedMethods.length > 1 && (
          <Col md={3}>
            <Form.Group controlId="method">
              <Form.Label>{t('Method')}</Form.Label>
              <Form.Select value={way} onChange={(e) => setMethod(e.target.value)}>
                <option value="">{t('All')}</option>
                {usedMethods.filter(Boolean).map((m) => <option key={m} value={m}>{methodName(m)}</option>)}
              </Form.Select>
            </Form.Group>
          </Col>
        )}
      </Row>
      {data && (
        <Paper title={<>{t('Fee collection')}<div className="small">{formatDate(from)}{!oneDay && ` – ${formatDate(to)}`}</div></>} signatures={[t('Cashier / Manager')]}>
          {payments.length === 0 ? <Empty icon="bi-cash-coin">{t(oneDay ? 'No money was received on this day' : 'No money was received in these days')}</Empty> : (
            <>
              <Table bordered responsive size="sm" className="mb-2">
                <thead><tr><th>{t('Received by')}</th>{sheet.methods.map((m) => <th key={m} className="text-end">{methodName(m)}</th>)}<th className="text-end">{t('Total')}</th></tr></thead>
                <tbody>
                  {sheet.people.map((p) => <tr key={p.id}><td>{p.name || t('Not known')}</td>{p.amounts.map((a, i) => <td key={i} className="text-end">{a ? money(a) : '-'}</td>)}<td className="text-end">{money(p.total)}</td></tr>)}
                  <tr><th>{t('Total')}</th>{sheet.totals.map((a, i) => <th key={i} className="text-end">{money(a)}</th>)}<th className="text-end">{money(sheet.total)}</th></tr>
                </tbody>
              </Table>
              <p className="small mb-4">{t('{count} payments', { count })}{fines > 0 && <> • {t('Late fine in it')}: {money(fines)}</>}</p>
              <Table bordered responsive size="sm" className="small align-middle">
                <thead><tr><th>{t('Receipt number')}</th>{!oneDay && <th>{t('Date')}</th>}<th>{t('Student')}</th><th>{t('Fee')}</th><th>{t('Method')}</th><th>{t('Received by')}</th><th className="text-end">{t('Amount')}</th></tr></thead>
                <tbody>
                  {payments.map((p, i) => (
                    <tr key={i}>
                      <td>{receipt(p)}{p.enteredOn && p.enteredOn !== p.date && <div className="text-muted">{t('Entered on {date}', { date: formatDate(p.enteredOn) })}</div>}</td>
                      {!oneDay && <td className="text-nowrap">{formatDate(p.date)}</td>}
                      <td>{p.studentName || '-'}<div className="text-muted">{p.className}</div></td>
                      <td>{p.fee}</td>
                      <td>{methodName(p.method || '')}{p.transactionId && <div className="text-muted text-break">{p.transactionId}</div>}</td>
                      <td>{p.receivedByName || '-'}</td>
                      <td className="text-end">{money(received(p))}{p.fine > 0 && <div className="text-muted">{t('Late fine')} {money(p.fine)}</div>}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}
          {cancelled.length > 0 && (
            <>
              <h6 className="mt-4">{t('Cancelled payments, not counted above')}</h6>
              <Table bordered responsive size="sm" className="small align-middle">
                <thead><tr><th>{t('Receipt number')}</th><th>{t('Received on')}</th><th>{t('Student')}</th><th>{t('Cancelled')}</th><th className="text-end">{t('Amount')}</th></tr></thead>
                <tbody>
                  {cancelled.map((p, i) => (
                    <tr key={i}>
                      <td>{receipt(p)}</td>
                      <td>{formatDate(p.date)}<div className="text-muted">{[methodName(p.method || ''), p.receivedByName].filter(Boolean).join(' • ')}</div></td>
                      <td>{p.studentName || '-'}<div className="text-muted">{p.className}</div></td>
                      <td>{[formatDate(p.cancelledOn), p.cancelledByName].filter(Boolean).join(' • ')}<div className="text-muted">{p.cancelReason}</div></td>
                      <td className="text-end">{money(received(p))}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}
        </Paper>
      )}
    </Page>
  );
};
