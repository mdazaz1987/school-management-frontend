import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Form, Modal, Row, Table } from 'react-bootstrap';
import { ChildPage } from '../components/ChildPage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CheckList, useFields } from '../components/Fields';
import { Empty, Loading, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { Booking, Meeting, meetingService, TeacherSlots } from '../services/meetingService';
import { SchoolClass } from '../types';
import { classLabel, formatDate } from '../utils/format';

const Place: React.FC<{ place?: string }> = ({ place }) =>
  place && /^https?:\/\//.test(place) ? <a href={place} target="_blank" rel="noopener noreferrer">{place}</a> : <>{place}</>;

const When: React.FC<{ meeting: Meeting }> = ({ meeting: m }) => (
  <div className="text-muted">
    <i className="bi bi-calendar-event me-1"></i>{formatDate(m.date)} • {m.startTime} - {m.endTime}
    {m.place && <> • <i className="bi bi-geo-alt me-1"></i><Place place={m.place} /></>}
    {m.note && <div style={{ whiteSpace: 'pre-wrap' }}>{m.note}</div>}
  </div>
);

const MeetingDialog: React.FC<{ classes: SchoolClass[]; onHide: () => void; onSaved: () => void }> = ({ classes, onHide, onSaved }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const [form, setForm] = useState({ title: t('Parent-teacher meeting'), date: today, startTime: '09:00', endTime: '12:00', slotMinutes: 10, place: '', note: '', classIds: [] as string[] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (part: Partial<typeof form>) => setForm((f) => ({ ...f, ...part }));
  const { input } = useFields(form, change);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await meetingService.create(form);
      onSaved();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Modal show onHide={onHide} size="lg">
      <Form onSubmit={submit}>
        <Modal.Header closeButton><Modal.Title>{t('Plan a meeting')}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Row>
            {input('title', 'Title', { md: 8, required: true })}
            {input('date', 'Date', { md: 4, type: 'date', min: today, required: true })}
            {input('startTime', 'From', { md: 4, type: 'time', required: true })}
            {input('endTime', 'To', { md: 4, type: 'time', required: true })}
            {input('slotMinutes', 'Minutes for each parent', { md: 4, type: 'number', min: 5, max: 120, required: true })}
            {input('place', 'Place', { md: 12, hint: 'A room, or the link of an online meeting.' })}
            {input('note', 'Note', { md: 12, rows: 2 })}
          </Row>
          <CheckList id="class" label="Classes (none ticked: all)" options={classes.map((c) => ({ value: c.id, label: classLabel(c) }))} selected={form.classIds} onChange={(classIds) => change({ classIds })} />
          <p className="small text-muted mb-0">{t('The parents of these classes are told, and can then choose a time with each teacher.')}</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('Save')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

/** Who comes when. Teachers get only their own appointments from the server. */
const Appointments: React.FC<{ meeting: Meeting; showTeacher?: boolean }> = ({ meeting, showTeacher }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const { data, loading, error, setError, reload } = useLoad(() => meetingService.bookings(meeting.id), [meeting.id]);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const cancel = async () => {
    const { id } = cancelling!;
    setCancelling(null);
    try {
      await meetingService.cancel(meeting.id, id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  if (loading && !data) return <Loading />;
  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {!data?.length ? <p className="text-muted mb-0">{t('No appointments yet')}</p> : (
        <Table responsive hover size="sm" className="mb-0 align-middle">
          <thead><tr><th>{t('Time')}</th>{showTeacher && <th>{t('Teacher')}</th>}<th>{t('Student')}</th><th>{t('Parent')}</th><th></th></tr></thead>
          <tbody>
            {data.map((b) => (
              <tr key={b.id}>
                <td><strong>{b.time}</strong></td>
                {showTeacher && <td>{b.teacherName}</td>}
                <td>{b.studentName} <span className="small text-muted">{b.className}</span></td>
                <td>{b.parentName || '-'}</td>
                <td className="text-end">{meeting.date >= today && <Button size="sm" variant="outline-danger" className="d-print-none" onClick={() => setCancelling(b)}>{t('Cancel appointment')}</Button>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <ConfirmDialog show={!!cancelling} title={t('Cancel this appointment?')} confirm={t('Cancel appointment')} onHide={() => setCancelling(null)} onConfirm={cancel}>
        {t('The other side is told about it.')}
      </ConfirmDialog>
    </>
  );
};

/** For the office, which plans meetings, and for teachers, who see who comes. */
export const Meetings: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { today } = useSchool();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [meetings, classes] = await Promise.all([meetingService.list(), office ? classService.getAllClasses() : []]);
    return { meetings, classes };
  }, [user?.schoolId, office]);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Meeting | null>(null);
  const remove = async () => {
    const { id } = deleting!;
    setDeleting(null);
    try {
      await meetingService.remove(id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <Page
      title={t('Parent-teacher meetings')}
      actions={
        <>
          <Button variant="outline-secondary" onClick={() => window.print()}><i className="bi bi-printer me-2"></i>{t('Print')}</Button>
          {office && <Button onClick={() => setAdding(true)}><i className="bi bi-plus-lg me-2"></i>{t('Plan a meeting')}</Button>}
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      {data?.meetings.length === 0 && <Empty icon="bi-calendar-heart">{t('No meetings planned')}</Empty>}
      {data?.meetings.map((m) => (
        <Card key={m.id} className="border-0 shadow-sm mb-4">
          <Card.Header className="bg-white d-flex justify-content-between align-items-start gap-2">
            <div>
              <h5 className="mb-1">{m.title} {m.date < today && <Badge bg="secondary">{t('Over')}</Badge>}</h5>
              <When meeting={m} />
              {office && <div className="small text-muted">{t('Classes')}: {m.classIds.length ? m.classIds.map((id) => classLabel(data.classes.find((c) => c.id === id))).filter(Boolean).join(', ') : t('All classes')}</div>}
            </div>
            {office && <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(m)}><i className="bi bi-trash"></i></Button>}
          </Card.Header>
          <Card.Body><Appointments meeting={m} showTeacher={office} /></Card.Body>
        </Card>
      ))}
      {adding && <MeetingDialog classes={(data?.classes || []).filter((c) => c.isActive)} onHide={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      <ConfirmDialog show={!!deleting} title={t('Delete "{name}"?', { name: deleting?.title || '' })} confirm={t('Delete')} onHide={() => setDeleting(null)} onConfirm={remove}>
        {t('All appointments are deleted too. Everybody who has one is told.')}
      </ConfirmDialog>
    </Page>
  );
};

const TeacherTimes: React.FC<{ of: TeacherSlots; busy: boolean; onBook: (time: string) => void; onCancel: (booking: Booking) => void }> = ({ of, busy, onBook, onCancel }) => {
  const { t } = useLang();
  const free = of.slots.filter((s) => s.free);
  return (
    <div className="border-top py-3">
      <div className="mb-2">
        <strong>{of.teacherName}</strong> {of.classTeacher && <Badge bg="info">{t('Class teacher')}</Badge>}
        {of.subjects.length > 0 && <span className="small text-muted ms-2">{of.subjects.join(', ')}</span>}
      </div>
      {of.booking ? (
        <div className="d-flex flex-wrap align-items-center gap-3">
          <span className="text-success"><i className="bi bi-check-circle me-1"></i>{t('Your appointment is at {time}', { time: of.booking.time })}</span>
          <Button size="sm" variant="outline-danger" disabled={busy} onClick={() => onCancel(of.booking!)}>{t('Cancel appointment')}</Button>
        </div>
      ) : free.length === 0 ? <span className="text-muted">{t('No free times')}</span> : (
        <div className="d-flex flex-wrap gap-2">
          {free.map((s) => <Button key={s.time} size="sm" variant="outline-primary" disabled={busy} onClick={() => onBook(s.time)}>{s.time}</Button>)}
        </div>
      )}
    </div>
  );
};

const ChildMeeting: React.FC<{ meeting: Meeting; childId: string }> = ({ meeting, childId }) => {
  const { t } = useLang();
  const { data, loading, error, reload } = useLoad(() => meetingService.slots(meeting.id, childId), [meeting.id, childId]);
  const [failed, setFailed] = useState('');
  const [busy, setBusy] = useState(false);
  const act = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setFailed('');
    try {
      await work();
    } catch (e) {
      setFailed(errorText(e));
    }
    await reload(); // also after a failure: somebody else may have taken the time
    setBusy(false);
  };
  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Body>
        <h5>{meeting.title}</h5>
        <When meeting={meeting} />
        <div className="mt-3">
          {(error || failed) && <Alert variant="danger">{error || failed}</Alert>}
          {loading && !data && <Loading />}
          {data?.length === 0 && <p className="text-muted">{t('No teacher is entered for this class yet')}</p>}
          {data?.map((x) => (
            <TeacherTimes
              key={x.teacherId}
              of={x}
              busy={busy}
              onBook={(time) => act(() => meetingService.book(meeting.id, { studentId: childId, teacherId: x.teacherId, time }))}
              onCancel={(b) => act(() => meetingService.cancel(meeting.id, b.id))}
            />
          ))}
        </div>
      </Card.Body>
    </Card>
  );
};

const ChildMeetings: React.FC<{ childId: string; classId: string }> = ({ childId, classId }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const { data, loading, error } = useLoad(() => meetingService.list(), []);
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (loading) return <Loading />;
  const coming = (data || []).filter((m) => m.date >= today && (!m.classIds.length || m.classIds.includes(classId))).reverse();
  if (!coming.length) return <Empty icon="bi-calendar-heart">{t('No meetings planned')}</Empty>;
  return <>{coming.map((m) => <ChildMeeting key={m.id} meeting={m} childId={childId} />)}</>;
};

export const ParentMeetings: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('Parent-teacher meetings')}>{(child) => <ChildMeetings childId={child.id} classId={child.classId} />}</ChildPage>;
};
