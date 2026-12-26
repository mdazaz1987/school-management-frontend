import React, { useState } from 'react';
import { Alert, Button, Card, Col, Form, Modal, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useFields } from '../components/Fields';
import { Empty, Loading, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { facilityService } from '../services/facilityService';
import { Hostel, HostelRoom } from '../types';
import { isMonthly } from '../utils/feePlan';

const FOR_WHOM = [{ value: 'BOYS', label: 'Boys' }, { value: 'GIRLS', label: 'Girls' }, { value: 'EVERYONE', label: 'Everyone' }];
const NEW: Partial<Hostel> = { forWhom: 'BOYS', rooms: [{ number: '1', beds: 4 }] };

/** The number after the last one, so that a row of rooms is quickly made: 101, 102, 103. */
const nextNumber = (rooms: HostelRoom[]) => {
  const last = rooms[rooms.length - 1]?.number || '0';
  return last.replace(/\d+$/, (n) => String(Number(n) + 1).padStart(n.length, '0'));
};

const HostelForm: React.FC<{ hostel: Partial<Hostel>; onHide: () => void; onSaved: () => void }> = ({ hostel, onHide, onSaved }) => {
  const { t } = useLang();
  const { rules } = useSchool();
  const [form, setForm] = useState<Partial<Hostel>>(hostel);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (part: Partial<Hostel>) => setForm((f) => ({ ...f, ...part }));
  const { input, select } = useFields<Partial<Hostel>>(form, change);
  const rooms = form.rooms || [];
  const room = (i: number, part: Partial<HostelRoom>) => change({ rooms: rooms.map((r, n) => (n === i ? { ...r, ...part } : r)) });
  const number = (text: string) => (text === '' ? undefined : Number(text));
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await facilityService.saveHostel(form);
      onSaved();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Modal show size="lg" onHide={onHide} backdrop="static">
      <Form onSubmit={save}>
        <Modal.Header closeButton><Modal.Title>{t(hostel.id ? 'Edit hostel' : 'New hostel')}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{t(error)}</Alert>}
          <Row>
            {input('name', 'Name', { md: 5, required: true, maxLength: 60 })}
            {select('forWhom', 'For', FOR_WHOM, { md: 3, required: true })}
            {input('yearlyFee', isMonthly(rules, 'HOSTEL') ? 'Fee per month' : 'Fee per academic year', { md: 4, type: 'number', min: 0, step: 0.01, required: true })}
            {input('wardenName', 'Warden', { md: 6 })}
            {input('wardenPhone', 'Phone of the warden', { md: 6, type: 'tel' })}
            {input('rules', 'Rules of the hostel', { md: 12, rows: 4, maxLength: 4000, hint: 'Students of the hostel and their parents read them in the app.' })}
          </Row>
          <h6>{t('Rooms')}</h6>
          <Row className="g-2 small text-muted">
            <Col xs={4}>{t('Number or name')}</Col><Col xs={3}>{t('Beds')}</Col><Col xs={4}>{t('Own fee, if different')}</Col>
          </Row>
          {rooms.map((r, i) => (
            <Row key={i} className="g-2 mb-2">
              <Col xs={4}><Form.Control required maxLength={20} aria-label={`${t('Room')} ${i + 1}`} value={r.number} onChange={(e) => room(i, { number: e.target.value })} /></Col>
              <Col xs={3}><Form.Control required type="number" min={1} max={200} aria-label={`${t('Beds')} ${i + 1}`} value={r.beds || ''} onChange={(e) => room(i, { beds: Number(e.target.value) })} /></Col>
              <Col xs={4}><Form.Control type="number" min={0} step={0.01} aria-label={`${t('Own fee, if different')} ${i + 1}`} placeholder={form.yearlyFee === undefined ? '' : String(form.yearlyFee)} value={r.yearlyFee ?? ''} onChange={(e) => room(i, { yearlyFee: number(e.target.value) })} /></Col>
              <Col xs={1}><Button variant="link" className="text-danger p-1" aria-label={`${t('Remove')} ${i + 1}`} onClick={() => change({ rooms: rooms.filter((_, n) => n !== i) })}><i className="bi bi-x-lg"></i></Button></Col>
            </Row>
          ))}
          <Button size="sm" variant="outline-primary" onClick={() => change({ rooms: [...rooms, { number: nextNumber(rooms), beds: rooms[rooms.length - 1]?.beds || 4 }] })}>{t('Add a room')}</Button>
          {hostel.id && <p className="small text-muted mt-3 mb-0">{t('A new fee is for students who move in from now on. Fees that already exist stay as they are.')}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={busy}>{busy ? t('Saving...') : t('Save')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

const Residents: React.FC<{ hostel: Hostel; onHide: () => void }> = ({ hostel, onHide }) => {
  const { t } = useLang();
  const { data, loading, error } = useLoad(() => facilityService.inHostel(hostel.id), [hostel.id]);
  const people = [...(data || [])].sort((a, b) => (a.room || '').localeCompare(b.room || '', undefined, { numeric: true }) || a.name.localeCompare(b.name));
  return (
    <Modal show onHide={onHide} scrollable>
      <Modal.Header closeButton><Modal.Title>{hostel.name}</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {loading ? <Loading /> : !people.length ? <Empty icon="bi-people">{t('No students yet. Choose the hostel when a student is admitted or edited.')}</Empty> : (
          <Table className="mb-0">
            <thead><tr><th>{t('Room')}</th><th>{t('Student')}</th><th>{t('Class')}</th></tr></thead>
            <tbody>{people.map((p) => <tr key={p.studentId}><td>{p.room}</td><td><Link to={`/students/${p.studentId}`}>{p.name}</Link></td><td>{p.className}</td></tr>)}</tbody>
          </Table>
        )}
      </Modal.Body>
    </Modal>
  );
};

/** The hostels of the school: rooms and free beds, the fee and the rules. */
export const Hostels: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { money, rules } = useSchool();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const { data, loading, error, setError, reload } = useLoad(() => facilityService.hostels(), [user?.schoolId]);
  const [editing, setEditing] = useState<Partial<Hostel> | null>(null);
  const [open, setOpen] = useState<Hostel | null>(null);
  const [removing, setRemoving] = useState<Hostel | null>(null);
  const remove = async () => {
    const id = removing!.id;
    setRemoving(null);
    try {
      await facilityService.removeHostel(id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <Page
      title={t('Hostel')}
      actions={office && <Button onClick={() => setEditing(NEW)}><i className="bi bi-plus-lg me-2"></i>{t('New hostel')}</Button>}
      error={error} onCloseError={() => setError('')} loading={loading && !data}
    >
      {data?.length === 0 && <Card className="border-0 shadow-sm"><Empty icon="bi-house-door">{t('No hostel yet. Add one with its rooms, fee and rules; then it can be chosen at admission.')}</Empty></Card>}
      <Row className="g-3">
        {data?.map((h) => {
          const beds = h.rooms.reduce((sum, r) => sum + r.beds, 0);
          const taken = h.rooms.reduce((sum, r) => sum + (r.taken || 0), 0);
          return (
            <Col lg={6} key={h.id}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center gap-2">
                  <div>
                    <h5 className="mb-0">{h.name}</h5>
                    <small className="text-muted">{t(FOR_WHOM.find((x) => x.value === h.forWhom)?.label || 'Everyone')} • {money(h.yearlyFee)} {t(isMonthly(rules, 'HOSTEL') ? 'per month' : 'per academic year')}</small>
                  </div>
                  {office && (
                    <div className="text-nowrap">
                      <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={`${t('Edit')} ${h.name}`} onClick={() => setEditing(h)}><i className="bi bi-pencil"></i></Button>
                      {!taken && <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={`${t('Delete')} ${h.name}`} onClick={() => setRemoving(h)}><i className="bi bi-trash"></i></Button>}
                    </div>
                  )}
                </Card.Header>
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <strong>{t('{free} of {beds} beds free', { free: Math.max(0, beds - taken), beds })}</strong>
                    <Button size="sm" variant="link" onClick={() => setOpen(h)}>{t('Students')} ({taken})</Button>
                  </div>
                  <div className="d-flex flex-wrap gap-2 mb-2">
                    {h.rooms.map((r) => (
                      <span key={r.number} className={`border rounded px-2 py-1 small ${(r.taken || 0) >= r.beds ? 'bg-light text-muted' : ''}`} title={money(r.yearlyFee ?? h.yearlyFee)}>
                        <strong>{r.number}</strong> {r.taken || 0}/{r.beds}
                      </span>
                    ))}
                  </div>
                  {(h.wardenName || h.wardenPhone) && <div className="small">{t('Warden')}: {[h.wardenName, h.wardenPhone].filter(Boolean).join(', ')}</div>}
                  {h.rules && <div className="small text-muted mt-2" style={{ whiteSpace: 'pre-wrap' }}>{h.rules}</div>}
                </Card.Body>
              </Card>
            </Col>
          );
        })}
      </Row>
      {editing && <HostelForm hostel={editing} onHide={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {open && <Residents hostel={open} onHide={() => setOpen(null)} />}
      <ConfirmDialog show={!!removing} title={t('Delete this hostel?')} confirm={t('Delete')} onHide={() => setRemoving(null)} onConfirm={remove}>
        {removing?.name}. {t('This cannot be undone.')}
      </ConfirmDialog>
    </Page>
  );
};
