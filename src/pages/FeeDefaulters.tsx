import React, { useState } from 'react';
import { Button, Col, Form, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FeeTabs } from '../components/FeeTabs';
import { Empty, Page } from '../components/Page';
import { Paper } from '../components/Paper';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { feeAccountsService } from '../services/feeAccountsService';
import { feeService } from '../services/feeService';
import { saveForExcel, sumOf } from '../utils/feeAccounts';
import { classLabel, daysUntil, formatDate } from '../utils/format';

/** Students whose fees are late, class by class, to print and to call the parents. */
export const FeeDefaulters: React.FC = () => {
  const { t } = useLang();
  const { money, rules, today } = useSchool();
  const [classId, setClassId] = useState('');
  const [least, setLeast] = useState('');
  const { data, loading, error } = useLoad(async () => {
    const [owing, classes] = await Promise.all([feeAccountsService.defaulters(), feeService.classes()]);
    return { owing, classes };
  }, []);

  const place = new Map((data?.classes || []).map((c, i) => [c.id, i]));
  const at = (id?: string | null) => place.get(id || '') ?? place.size;
  const shown = (data?.owing || [])
    .filter((s) => !classId || s.classId === classId)
    .filter((s) => !Number(least) || -(daysUntil(s.since, rules?.timezone) ?? 0) >= Number(least))
    .sort((a, b) => at(a.classId) - at(b.classId) || (a.studentName || '').localeCompare(b.studentName || ''));
  const withFine = shown.some((s) => s.fine > 0);
  const columns = withFine ? 7 : 5;

  const download = () => saveForExcel([
    [t('Class'), t('Roll number'), t('Admission number'), t('Student'), t('Parent'), t('Phone'), t('Fee'), t('Unpaid since'), t('Amount'), t('Late fine'), t('Total')],
    ...shown.map((s) => [s.className, s.rollNumber, s.admissionNumber, s.studentName, s.parentName, s.phone, s.fees.map((f) => f.fee).join('; '), s.since, s.amount, s.fine, sumOf([s], (x) => x.amount + x.fine)]),
  ], `fees-not-paid-${today}`);

  return (
    <Page
      title={t('Not paid in time')}
      actions={
        <>
          <Button variant="outline-primary" disabled={!shown.length} onClick={download}><i className="bi bi-file-earmark-spreadsheet me-2"></i>{t('For Excel')}</Button>
          <Button disabled={!shown.length} onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
        </>
      }
      error={error}
      loading={loading && !data}
    >
      <FeeTabs />
      <Row className="g-2 mb-3 d-print-none">
        <Col xs={6} md={3}>
          <Form.Group controlId="classId">
            <Form.Label>{t('Class')}</Form.Label>
            <Form.Select value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">{t('All classes')}</option>
              {data?.classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
            </Form.Select>
          </Form.Group>
        </Col>
        <Col xs={6} md={3}>
          <Form.Group controlId="least">
            <Form.Label>{t('Late by at least (days)')}</Form.Label>
            <Form.Control type="number" min={0} placeholder="0" value={least} onChange={(e) => setLeast(e.target.value)} />
          </Form.Group>
        </Col>
      </Row>
      {data && (shown.length === 0 ? <Empty icon="bi-emoji-smile">{t('Nobody is late with the fees')}</Empty> : (
        <Paper title={<>{t('Fees not paid in time')}<div className="small">{formatDate(today)}</div></>}>
          <p className="mb-2">{t('{count} students', { count: shown.length })} • {t('Total')}: <strong>{money(sumOf(shown, (s) => s.amount + s.fine))}</strong></p>
          <Table bordered responsive size="sm" className="small align-middle">
            <thead>
              <tr>
                <th>{t('Student')}</th><th>{t('Parent')}</th><th>{t('Fee')}</th><th>{t('Unpaid since')}</th><th className="text-end">{t('Amount')}</th>
                {withFine && <><th className="text-end">{t('Late fine')}</th><th className="text-end">{t('Total')}</th></>}
              </tr>
            </thead>
            {Array.from(new Set(shown.map((s) => s.classId || ''))).map((id) => {
              const of = shown.filter((s) => (s.classId || '') === id);
              return (
                <tbody key={id}>
                  <tr className="table-light">
                    <th colSpan={columns}>{[of[0].className || t('No class'), t('{count} students', { count: of.length }), money(sumOf(of, (s) => s.amount + s.fine))].join(' • ')}</th>
                  </tr>
                  {of.map((s) => (
                    <tr key={s.studentId}>
                      <td><Link className="text-reset" to={`/fees/student/${s.studentId}`}>{s.studentName || '-'}</Link><div className="text-muted">{[s.rollNumber && `${t('Roll number')} ${s.rollNumber}`, s.left && t('Left the school')].filter(Boolean).join(' • ')}</div></td>
                      <td>{s.parentName || '-'}<div>{s.phone && <a className="text-reset" href={`tel:${s.phone}`}>{s.phone}</a>}</div></td>
                      <td>{s.fees.map((f) => <div key={f.feeId}>{f.fee}{s.fees.length > 1 && `: ${money(f.amount + f.fine)}`}</div>)}</td>
                      <td className="text-nowrap">{formatDate(s.since)}<div className="text-muted">{t('{days} days', { days: -(daysUntil(s.since, rules?.timezone) ?? 0) })}</div></td>
                      <td className="text-end">{money(s.amount)}</td>
                      {withFine && <><td className="text-end">{s.fine ? money(s.fine) : '-'}</td><td className="text-end">{money(s.amount + s.fine)}</td></>}
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </Table>
        </Paper>
      ))}
    </Page>
  );
};
