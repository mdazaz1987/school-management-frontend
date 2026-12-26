import React, { useState } from 'react';
import { Alert, Button, Form, Row, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { HealthRecord, healthService } from '../services/healthService';
import { formatDate } from '../utils/format';
import { Facts, Section, useFields } from './Fields';
import { Loading } from './Page';

const HealthForm: React.FC<{ studentId: string; record: HealthRecord; onHide: () => void; onSaved: (record: HealthRecord) => void }> = ({ studentId, record, onHide, onSaved }) => {
  const { t } = useLang();
  const [form, setForm] = useState(record);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { input } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onSaved(await healthService.save(studentId, form));
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Form onSubmit={submit}>
      {error && <Alert variant="danger">{error}</Alert>}
      <Row>
        {input('allergies', 'Allergies', { rows: 2 })}
        {input('conditions', 'Illnesses', { rows: 2, hint: 'For example asthma or diabetes' })}
        {input('medicines', 'Medicines', { rows: 2, hint: 'What the child takes, and when' })}
        {input('vaccinations', 'Vaccinations', { rows: 2 })}
        {input('heightCm', 'Height (cm)', { md: 3, type: 'number', min: 30, max: 250, step: 'any' })}
        {input('weightKg', 'Weight (kg)', { md: 3, type: 'number', min: 1, max: 300, step: 'any', hint: 'Earlier values are kept with their date.' })}
        {input('vision', 'Eyesight')}
        {input('emergencyName', 'Whom to call in an emergency')}
        {input('emergencyPhone', 'Emergency phone', { type: 'tel' })}
        {input('doctorName', 'Doctor')}
        {input('doctorPhone', 'Phone of the doctor', { type: 'tel' })}
        {input('notes', 'More to know', { md: 12, rows: 2 })}
      </Row>
      <Button type="submit" disabled={busy} className="me-2">{t('Save')}</Button>
      <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
    </Form>
  );
};

/** Health details of a student. The server says who may change them. */
export const HealthDetails: React.FC<{ studentId: string }> = ({ studentId }) => {
  const { t } = useLang();
  const { data, setData, loading, error } = useLoad(() => healthService.get(studentId), [studentId]);
  const [editing, setEditing] = useState(false);
  if (loading) return <Loading />;
  if (error || !data) return <Alert variant="warning">{error}</Alert>;
  const phone = (number?: string) => number && <a href={`tel:${number}`}>{number}</a>;
  const r = data;
  return (
    <Section
      title="Health"
      hint="Only the office, the parents, the teachers of the class and the student see this."
      actions={r.editable && !editing && <Button size="sm" onClick={() => setEditing(true)}><i className="bi bi-pencil me-2"></i>{t('Edit')}</Button>}
    >
      {editing ? <HealthForm studentId={studentId} record={r} onHide={() => setEditing(false)} onSaved={(saved) => { setData(saved); setEditing(false); }} /> : (
        <>
          <Facts facts={[
            ['Allergies', r.allergies && <strong className="text-danger">{r.allergies}</strong>], ['Illnesses', r.conditions], ['Medicines', r.medicines],
            ['Whom to call in an emergency', r.emergencyName], ['Emergency phone', phone(r.emergencyPhone)],
            ['Doctor', r.doctorName], ['Phone of the doctor', phone(r.doctorPhone)], ['Vaccinations', r.vaccinations],
            ['Height (cm)', r.heightCm], ['Weight (kg)', r.weightKg], ['Eyesight', r.vision], ['More to know', r.notes],
          ]} />
          {(r.measurements?.length || 0) > 1 && (
            <>
              <h6 className="mt-4">{t('Height and weight over time')}</h6>
              <Table size="sm" className="mb-0" style={{ maxWidth: 420 }}>
                <thead><tr><th>{t('Date')}</th><th className="text-end">{t('Height (cm)')}</th><th className="text-end">{t('Weight (kg)')}</th></tr></thead>
                <tbody>
                  {[...r.measurements!].reverse().map((m) => (
                    <tr key={m.date}><td>{formatDate(m.date)}</td><td className="text-end">{m.heightCm ?? '-'}</td><td className="text-end">{m.weightKg ?? '-'}</td></tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}
          {r.updatedAt && <div className="small text-muted mt-3">{t('Last changed on {date} by {name}', { date: formatDate(r.updatedAt), name: r.updatedByName || '-' })}</div>}
        </>
      )}
    </Section>
  );
};
