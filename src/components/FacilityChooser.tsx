import React from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { FacilityChoice } from '../services/facilityService';
import { Facilities, FeePlan, Hostel, HostelRoom, SchoolRules } from '../types';

type Kind = 'own' | 'transport' | 'hostel';

export const chargeFor = (rules: SchoolRules | null, km?: number) =>
  km ? rules?.transportCharges.find((c) => km <= c.upToKm) : undefined; // sorted by the server, the shortest first

const kindOf = (c: Facilities): Kind => (c.hostelId !== undefined ? 'hostel' : c.transportKm !== undefined ? 'transport' : 'own');

/** Nothing half filled in: a hostel needs a room, transport a distance with a charge. */
export const isComplete = (c: Facilities, rules: SchoolRules | null) =>
  kindOf(c) === 'hostel' ? !!(c.hostelId && c.room) : kindOf(c) === 'transport' ? !!chargeFor(rules, c.transportKm) : true;

/** Where the student lives and how they come: on their own, with the transport of the school, or in its hostel. */
export const FacilityChooser: React.FC<{
  value: FacilityChoice;
  onChange: (value: FacilityChoice) => void;
  /** Where the student is now: that room can be chosen even when it is full */
  current?: Facilities;
  hostels: Hostel[];
  gender?: string;
  /** Only the office may change the amount */
  office: boolean;
}> = ({ value, onChange, current, hostels, gender, office }) => {
  const { t } = useLang();
  const { rules, money } = useSchool();
  const kind = kindOf(value);
  const kinds: [Kind, string][] = [
    ['own', 'Day scholar, comes on their own'],
    ...(rules?.transportEnabled || current?.transportKm ? [['transport', 'Day scholar, with the school transport'] as [Kind, string]] : []),
    ...(rules?.hostelEnabled || current?.hostelId ? [['hostel', 'Lives in the hostel'] as [Kind, string]] : []),
  ];
  const suitable = hostels.filter((h) => h.id === value.hostelId || h.forWhom === 'EVERYONE' || !gender || gender === 'OTHER' || h.forWhom === (gender === 'MALE' ? 'BOYS' : 'GIRLS'));
  const hostel = hostels.find((h) => h.id === value.hostelId);
  const room = hostel?.rooms.find((r) => r.number === value.room);
  const roomFee = (r: HostelRoom) => r.yearlyFee ?? hostel?.yearlyFee ?? 0;
  const isHere = (r: HostelRoom) => current?.hostelId === hostel?.id && current?.room === r.number;
  const charge = chargeFor(rules, value.transportKm);
  const yearly = kind === 'hostel' ? room && roomFee(room) : charge?.yearlyFee;
  const plan: FeePlan | undefined = rules?.feePlans.find((p) => p.feeType === (kind === 'hostel' ? 'HOSTEL' : 'TRANSPORT'));
  const change = (part: Partial<FacilityChoice>) => onChange({ ...value, ...part });

  return (
    <>
      <div className="mb-3">
        {kinds.map(([key, label]) => (
          <Form.Check
            key={key} type="radio" name="facility" id={`facility-${key}`} label={t(label)} checked={kind === key}
            onChange={() => onChange(key === kindOf(current || {}) ? { ...current } : key === 'hostel' ? { hostelId: '' } : key === 'transport' ? { transportKm: 0 } : {})}
          />
        ))}
      </div>
      {kind === 'hostel' && (
        <Row>
          <Col md={4}>
            <Form.Group className="mb-3" controlId="hostelId">
              <Form.Label>{t('Hostel')} <span className="text-danger">*</span></Form.Label>
              <Form.Select required value={value.hostelId || ''} onChange={(e) => onChange({ hostelId: e.target.value })}>
                <option value="">{t('Choose')}</option>
                {suitable.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </Form.Select>
              {!suitable.length && <Form.Text className="text-danger">{t('No hostel fits. Add one on the Hostel page.')}</Form.Text>}
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group className="mb-3" controlId="hostelRoom">
              <Form.Label>{t('Room')} <span className="text-danger">*</span></Form.Label>
              <Form.Select required disabled={!hostel} value={value.room || ''} onChange={(e) => change({ room: e.target.value })}>
                <option value="">{t('Choose')}</option>
                {hostel?.rooms.map((r) => {
                  const free = Math.max(0, r.beds - (r.taken || 0));
                  return (
                    <option key={r.number} value={r.number} disabled={!free && !isHere(r)}>
                      {[r.number, isHere(r) ? t('lives here now') : free ? t('{free} of {beds} beds free', { free, beds: r.beds }) : t('full'), money(roomFee(r))].join(' • ')}
                    </option>
                  );
                })}
              </Form.Select>
            </Form.Group>
          </Col>
          {hostel?.rules && <Col xs={12} className="small text-muted mb-3"><strong>{t('Rules of the hostel')}</strong><div style={{ whiteSpace: 'pre-wrap' }}>{hostel.rules}</div></Col>}
        </Row>
      )}
      {kind === 'transport' && !!rules?.transportCharges.length && (
        <div className="small text-muted mb-2">
          {rules.transportCharges.map((c, i) => (
            <React.Fragment key={c.upToKm}>{i > 0 && ' • '}<span className={c === charge ? 'fw-bold text-body' : ''}>{t('Up to {km} km: {amount}', { km: c.upToKm, amount: money(c.yearlyFee) })}</span></React.Fragment>
          ))}
        </div>
      )}
      {kind === 'transport' && (
        <Row>
          <Col md={4}>
            <Form.Group className="mb-3" controlId="transportKm">
              <Form.Label>{t('Distance from the school (km)')} <span className="text-danger">*</span></Form.Label>
              <Form.Control required type="number" min={0.1} step={0.1} value={value.transportKm || ''} onChange={(e) => change({ transportKm: Number(e.target.value) || 0 })} />
              {!!charge && <Form.Text>{t('Charge used: up to {km} km', { km: charge.upToKm })}</Form.Text>}
              {!!value.transportKm && !charge && <Form.Text className="text-danger">{t('No transport charge is set for this distance. Add it on the Transport page.')}</Form.Text>}
            </Form.Group>
          </Col>
          <Col md={8}>
            <Form.Group className="mb-3" controlId="pickupPoint">
              <Form.Label>{t('Where the student gets on')}</Form.Label>
              <Form.Control maxLength={120} value={value.pickupPoint || ''} onChange={(e) => change({ pickupPoint: e.target.value })} />
            </Form.Group>
          </Col>
        </Row>
      )}
      {kind !== 'own' && yearly !== undefined && (
        <Alert variant="light" className="border mb-0">
          <div>{t(plan?.monthly ? 'Fee per month' : 'Fee for the academic year')}: <strong>{money(value.amount ?? yearly)}</strong></div>
          {plan && (plan.monthly || plan.instalments > 1) && (
            <div className="small text-muted">
              {plan.monthly ? t('For every month to the end of the academic year, or all at once') : t('Paid in {count} parts, or all at once', { count: plan.instalments })}
              {plan.fullPaymentDiscount > 0 && ` (${t('{percent}% less', { percent: plan.fullPaymentDiscount })})`}
            </div>
          )}
          <div className="small text-muted">{t('It is added to the fees of the student when you save.')}</div>
          {office && (
            <Form.Group className="mt-2" controlId="facilityAmount" style={{ maxWidth: 320 }}>
              <Form.Label className="small mb-1">{t(plan?.monthly ? 'Another amount per month for this student' : 'Another amount for this student')}</Form.Label>
              <Form.Control type="number" min={0} step={0.01} value={value.amount ?? ''} onChange={(e) => change({ amount: e.target.value === '' ? undefined : Number(e.target.value) })} />
              {!plan?.monthly && <Form.Text>{t('For example when the student joins in the middle of the year.')}</Form.Text>}
            </Form.Group>
          )}
        </Alert>
      )}
    </>
  );
};
