import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { errorText } from '../services/api';
import { DayPart, LeaveRequest } from '../services/leaveService';
import { closedOn, nextSchoolDay } from '../utils/attendanceYear';
import { addDays, formatDate, shortTime } from '../utils/format';

const TYPES = [
  { value: 'SICK', label: 'Sick Leave' },
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'FAMILY', label: 'Family Emergency' },
  { value: 'OTHER', label: 'Other' },
];
const LONGEST_DAYS = 60;
const LONGEST_REASON = 1000;

interface StudentLeaveDialogProps {
  show: boolean;
  onHide: () => void;
  onApply: (request: LeaveRequest, file?: File) => Promise<unknown>;
  onDone: () => void;
  /** Who decides about it. */
  note: string;
}

/** Asks the school for leave of a student: some days, one day or half a day. */
export const StudentLeaveDialog: React.FC<StudentLeaveDialogProps> = ({ show, onHide, onApply, onDone, note }) => {
  const { t } = useLang();
  const { rules, today } = useSchool();
  const fresh = () => ({ days: 1, date: nextSchoolDay(today, rules), dayPart: 'FULL' as DayPart, leaveType: 'SICK', reason: '' });
  const [form, setForm] = useState(fresh);
  const [file, setFile] = useState<File>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (part: Partial<typeof form>) => setForm((f) => ({ ...f, ...part }));

  useEffect(() => {
    if (!show) return;
    setForm(fresh());
    setFile(undefined);
    setError('');
    // Only when it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const last = form.date ? addDays(form.date, form.days - 1) : '';
  const noSchool = !!form.date && Array.from({ length: form.days }, (_, i) => addDays(form.date, i)).every((d) => closedOn(d, rules));
  const hours = (from?: string, to?: string) => (from && to ? ` (${shortTime(from)} - ${shortTime(to)})` : '');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { date, days, dayPart, leaveType, reason } = form;
      await onApply({ startDate: date, endDate: last, dayPart: days === 1 ? dayPart : 'FULL', leaveType, reason }, file);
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
          <div>
            <Modal.Title>{t('Apply for Leave')}</Modal.Title>
            <div className="small text-muted">{note}</div>
          </div>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{t(error)}</Alert>}
          <Row>
            <Form.Group as={Col} xs={5} className="mb-3" controlId="leaveDays">
              <Form.Label>{t('Number of days')}</Form.Label>
              <Form.Select value={form.days} onChange={(e) => set({ days: Number(e.target.value) })}>
                {Array.from({ length: LONGEST_DAYS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group as={Col} xs={7} className="mb-3" controlId="leaveDate">
              <Form.Label>{t(form.days === 1 ? 'Leave date' : 'First day')}</Form.Label>
              <Form.Control type="date" required value={form.date} onChange={(e) => set({ date: e.target.value })} />
            </Form.Group>
          </Row>
          {form.days > 1 && last && <p className="small text-muted">{t('Until {date}, holidays included.', { date: formatDate(last) })}</p>}
          {noSchool && <p className="small text-warning-emphasis">{t('There is no school then, so no leave is needed.')}</p>}
          {form.days === 1 && (
            <Form.Group className="mb-3" controlId="leavePart">
              <Form.Label>{t('Full or half day')}</Form.Label>
              <Form.Select value={form.dayPart} onChange={(e) => set({ dayPart: e.target.value as DayPart })}>
                <option value="FULL">{t('Full day')}</option>
                <option value="MORNING">{t('Morning')}{hours(rules?.workingStartTime, rules?.defaultBreakStartTime)}</option>
                <option value="AFTERNOON">{t('Afternoon')}{hours(rules?.defaultBreakEndTime, rules?.workingEndTime)}</option>
              </Form.Select>
            </Form.Group>
          )}
          <Form.Group className="mb-3" controlId="leaveType">
            <Form.Label>{t('Leave Type')}</Form.Label>
            <Form.Select value={form.leaveType} onChange={(e) => set({ leaveType: e.target.value })}>
              {TYPES.map((x) => <option key={x.value} value={x.value}>{t(x.label)}</option>)}
            </Form.Select>
          </Form.Group>
          <Form.Group className="mb-3" controlId="leaveReason">
            <Form.Label>{t('Reason')} <span className="text-danger">*</span></Form.Label>
            <Form.Control as="textarea" rows={3} required maxLength={LONGEST_REASON} placeholder={t('For example fever, or a family function')} value={form.reason} onChange={(e) => set({ reason: e.target.value })} />
            <Form.Text>{t('At most {count} characters', { count: LONGEST_REASON })}</Form.Text>
          </Form.Group>
          <Form.Group controlId="leaveFile">
            <Form.Label>{t("Letter or doctor's note (optional)")}</Form.Label>
            <Form.Control type="file" accept="application/pdf,image/*" onChange={(e) => setFile((e.target as HTMLInputElement).files?.[0])} />
            <Form.Text>{t('A PDF or a photo. Only your family, the class teacher and the school office can open it.')}</Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={saving || !form.reason.trim()}>{saving ? t('Saving...') : t('Apply for Leave')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};
