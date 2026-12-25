import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { errorText } from '../services/api';
import { LeaveRequest } from '../services/leaveService';

const STUDENT_TYPES = [
  { value: 'SICK', label: 'Sick Leave' },
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'FAMILY', label: 'Family Emergency' },
  { value: 'OTHER', label: 'Other' },
];
export const TEACHER_LEAVE_TYPES = [
  { value: 'PRIVILEGE', label: 'Privilege Leave' },
  { value: 'SICK', label: 'Sick Leave' },
  { value: 'OTHER', label: 'Other' },
];

interface LeaveDialogProps {
  show: boolean;
  onHide: () => void;
  onApply: (request: LeaveRequest) => Promise<unknown>;
  onDone: () => void;
  types?: { value: string; label: string }[];
  /** Who decides about it. */
  note?: string;
  children?: React.ReactNode;
}

/** Applies for leave: for a student, for a child and for a teacher. */
export const LeaveDialog: React.FC<LeaveDialogProps> = ({ show, onHide, onApply, onDone, types = STUDENT_TYPES, note, children }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const [form, setForm] = useState<LeaveRequest>({ startDate: today, endDate: today, reason: '', leaveType: 'SICK' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (show) {
      setForm({ startDate: today, endDate: today, reason: '', leaveType: 'SICK' });
      setError('');
    }
  }, [show, today]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onApply(form);
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide}>
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title>{t('Apply for Leave')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          {children}
          <Form.Group className="mb-3" controlId="leaveType">
            <Form.Label>{t('Leave Type')}</Form.Label>
            <Form.Select value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
              {types.map((x) => <option key={x.value} value={x.value}>{t(x.label)}</option>)}
            </Form.Select>
          </Form.Group>
          <Row>
            <Col sm={6}>
              <Form.Group className="mb-3" controlId="leaveStart">
                <Form.Label>{t('First day')}</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value, endDate: form.endDate < e.target.value ? e.target.value : form.endDate })}
                />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group className="mb-3" controlId="leaveEnd">
                <Form.Label>{t('Last day')}</Form.Label>
                <Form.Control type="date" required min={form.startDate} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group controlId="leaveReason">
            <Form.Label>{t('Reason')}</Form.Label>
            <Form.Control as="textarea" rows={3} required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Form.Group>
          {note && <p className="text-muted small mt-3 mb-0">{note}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={saving || !form.reason.trim()}>{t('Send')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};
