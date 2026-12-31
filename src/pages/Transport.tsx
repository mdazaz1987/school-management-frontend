import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { chargeFor } from '../components/FacilityChooser';
import { Section } from '../components/Fields';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { facilityService } from '../services/facilityService';
import { schoolService } from '../services/schoolService';
import { isMonthly } from '../utils/feePlan';
import { SaveBar } from './settings/SaveBar';
import { useSaver } from './settings/useSaver';

/** What the transport costs by distance, and who uses it. */
export const Transport: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { rules, money, reload } = useSchool();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const saver = useSaver();
  const { data, loading, error } = useLoad(() => facilityService.onTransport(), [user?.schoolId]);
  const [rows, setRows] = useState<{ km: string; fee: string }[]>([]);
  useEffect(() => {
    if (rules) setRows(rules.transportCharges.length ? rules.transportCharges.map((c) => ({ km: String(c.upToKm), fee: String(c.yearlyFee) })) : [{ km: '', fee: '' }]);
  }, [rules]);
  const monthly = isMonthly(rules, 'TRANSPORT');
  const feeLabel = monthly ? 'Fee per month' : 'Fee per academic year';
  const inForm = rows.filter((r) => r.km || r.fee).map((r) => `${Number(r.km)}:${Number(r.fee)}`).join();
  const unsaved = office && !!rules && inForm !== rules.transportCharges.map((c) => `${c.upToKm}:${c.yearlyFee}`).join();
  const row = (i: number, part: Partial<{ km: string; fee: string }>) => setRows((all) => all.map((r, n) => (n === i ? { ...r, ...part } : r)));
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    saver.run(async () => {
      await schoolService.updateConfiguration(user!.schoolId!, { configuration: { transportCharges: rows.map((r) => ({ upToKm: Number(r.km), yearlyFee: Number(r.fee) })) } });
      await reload();
    });
  };
  return (
    <Page title={t('Transport')} error={error} loading={(loading && !data) || !rules}>
      <Form onSubmit={save}>
        <Section title="Charges by distance" hint={monthly ? 'For a month. The app takes the first line that reaches the home of the student.' : 'For an academic year. The app takes the first line that reaches the home of the student.'}>
          <Row className="g-2 small text-muted mb-1" style={{ maxWidth: 560 }}>
            <Col xs={5}>{t('Up to (km)')}</Col><Col xs={5}>{t(feeLabel)}</Col>
          </Row>
          {rows.map((r, i) => (
            <Row key={i} className="g-2 mb-2" style={{ maxWidth: 560 }}>
              <Col xs={5}><Form.Control required disabled={!office} type="number" min={0.1} step={0.1} aria-label={`${t('Up to (km)')} ${i + 1}`} value={r.km} onChange={(e) => row(i, { km: e.target.value })} /></Col>
              <Col xs={5}><Form.Control required disabled={!office} type="number" min={0} step={0.01} aria-label={`${t(feeLabel)} ${i + 1}`} value={r.fee} onChange={(e) => row(i, { fee: e.target.value })} /></Col>
              {office && <Col xs={2}><Button variant="link" className="text-danger" aria-label={`${t('Remove')} ${i + 1}`} onClick={() => setRows((all) => all.filter((_, n) => n !== i))}><i className="bi bi-x-lg"></i></Button></Col>}
            </Row>
          ))}
          {office && <Button size="sm" variant="outline-primary" onClick={() => setRows((all) => [...all, { km: '', fee: '' }])}>{t('Add a distance')}</Button>}
          <p className="small text-muted mt-3 mb-0">
            {t('A new fee is for students who start from now on. Fees that already exist stay as they are.')}
            {office && <> <Link to="/settings?tab=fees">{t('Instalments and discount')}</Link></>}
          </p>
        </Section>
        {unsaved && <Alert variant="warning">{t('Not saved yet. The new charges count only after you press Save.')}</Alert>}
        {office && <SaveBar saver={saver} />}
      </Form>
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white"><h5 className="mb-0">{t('Students who use the transport')} ({data?.length || 0})</h5></Card.Header>
        {!data?.length ? <Empty icon="bi-bus-front">{t('Nobody yet. Choose the transport when a student is admitted or edited.')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Student')}</th><th>{t('Class')}</th><th>{t('Where the student gets on')}</th><th className="text-end">km</th><th className="text-end">{t(feeLabel)}</th></tr></thead>
            <tbody>
              {[...data].sort((a, b) => (a.pickupPoint || '').localeCompare(b.pickupPoint || '') || a.name.localeCompare(b.name)).map((p) => (
                <tr key={p.studentId}>
                  <td><Link to={`/students/${p.studentId}`}>{p.name}</Link></td><td>{p.className}</td><td>{p.pickupPoint || '-'}</td>
                  <td className="text-end">{p.transportKm}</td><td className="text-end">{chargeFor(rules, p.transportKm) ? money(chargeFor(rules, p.transportKm)!.yearlyFee) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
    </Page>
  );
};
