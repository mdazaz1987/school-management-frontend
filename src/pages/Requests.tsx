import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Form, Modal, Nav, Row, Table } from 'react-bootstrap';
import { ChildPage } from '../components/ChildPage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useFields } from '../components/Fields';
import { OwnPage } from '../components/OwnPage';
import { Empty, Loading, Page } from '../components/Page';
import { ReasonDialog } from '../components/ReasonDialog';
import { RequestPaper } from '../components/RequestPaper';
import { StatusBadge } from '../components/StatusBadge';
import { StudentPicker } from '../components/StudentPicker';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { OfficeRequest, RequestKind, requestService } from '../services/requestService';
import { studentService } from '../services/studentService';
import { Student } from '../types';
import { formatDate } from '../utils/format';

const What: React.FC<{ request: OfficeRequest }> = ({ request: r }) => {
  const { t } = useLang();
  return (
    <>
      <strong>{r.kind === 'GATE_PASS' ? t('Gate pass') : r.certificateName}</strong>
      {r.number && <span className="small text-muted ms-2">{r.number}</span>}
      {r.kind === 'GATE_PASS' && <div>{formatDate(r.date)} {r.time} • {[r.pickupPerson, r.pickupPhone].filter(Boolean).join(', ')}</div>}
      <div className="small text-muted">{r.reason}</div>
      {r.officeComment && <div className="small"><i className="bi bi-chat-left-text me-1"></i>{r.officeComment}</div>}
    </>
  );
};

/** Asks for a gate pass or a certificate. The office first chooses the student. */
const RequestDialog: React.FC<{ studentId?: string; kinds: RequestKind[]; onHide: () => void; onSaved: () => void }> = ({ studentId, kinds, onHide, onSaved }) => {
  const { t } = useLang();
  const { today, rules } = useSchool();
  const [student, setStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<Partial<OfficeRequest>>({ kind: kinds[0], date: today, time: '', pickupPerson: '', pickupPhone: '', certificateName: '', reason: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { input, select } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  const pass = form.kind === 'GATE_PASS';
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { kind, reason, date, time, pickupPerson, pickupPhone, certificateName } = form;
      await requestService.create({
        studentId: studentId || student?.id, kind, reason, ...(pass ? { date, time, pickupPerson, pickupPhone } : { certificateName }),
      });
      onSaved();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Modal show onHide={onHide}>
      <Form onSubmit={submit}>
        <Modal.Header closeButton><Modal.Title>{t('New request')}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          {!studentId && <div className="mb-3"><Form.Label>{t('Student')}</Form.Label><StudentPicker value={student} onChange={setStudent} /></div>}
          <Row>
            {kinds.length > 1 && select('kind', 'What do you need?', [{ value: 'GATE_PASS', label: 'Gate pass, to leave early' }, { value: 'CERTIFICATE', label: 'Certificate' }], { md: 12 })}
            {pass ? (
              <>
                {input('date', 'Day', { type: 'date', min: today, required: true })}
                {input('time', 'Time', { type: 'time', required: true })}
                {input('pickupPerson', 'Who picks up the child', { required: true })}
                {input('pickupPhone', 'Phone', { type: 'tel' })}
              </>
            ) : select('certificateName', 'Certificate', (rules?.certificateTemplates || []).map((c) => c.name), { md: 12, required: true, empty: 'Choose' })}
            {input('reason', 'Reason', { md: 12, rows: 2, required: true })}
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={busy || (!studentId && !student)}>{t('Send')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

const canPrint = (r: OfficeRequest) => r.status === 'APPROVED' || r.status === 'USED';

/** Requests of one student, for the family; or only the certificates. */
export const FamilyRequests: React.FC<{ studentId: string; kinds: RequestKind[]; certificatesOnly?: boolean }> = ({ studentId, kinds, certificatesOnly }) => {
  const { t } = useLang();
  const { data, loading, error, setError, reload } = useLoad(() => requestService.list(studentId), [studentId]);
  const [adding, setAdding] = useState(false);
  const shown = (data || []).filter((r) => !certificatesOnly || r.kind === 'CERTIFICATE');
  const [printing, setPrinting] = useState<OfficeRequest | null>(null);
  const withdraw = async (r: OfficeRequest) => {
    try {
      await requestService.cancel(r.id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <Card className="border-0 shadow-sm">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <h5 className="mb-0">{t(certificatesOnly ? 'Certificates' : 'Requests to the office')}</h5>
        <Button size="sm" onClick={() => setAdding(true)}><i className="bi bi-plus-lg me-1"></i>{t(certificatesOnly ? 'Ask for a certificate' : 'New request')}</Button>
      </Card.Header>
      {error && <Alert variant="danger" className="m-3" dismissible onClose={() => setError('')}>{error}</Alert>}
      {loading && !data ? <Loading /> : !shown.length ? <Empty>{t(certificatesOnly ? 'No certificates yet. Ask for one here; you can print it when the office has approved it.' : 'No requests yet')}</Empty> : (
        <Table responsive hover className="mb-0 align-middle">
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td><What request={r} /></td>
                <td><StatusBadge status={r.status} /></td>
                <td className="text-end text-nowrap">
                  {/* The server leaves out the text of a certificate that only the office prints */}
                  {canPrint(r) && (r.kind === 'GATE_PASS' || r.text) && <Button size="sm" variant="outline-secondary" onClick={() => setPrinting(r)}><i className="bi bi-printer me-1"></i>{t('Print')}</Button>}
                  {canPrint(r) && r.kind === 'CERTIFICATE' && !r.text && <span className="small text-muted">{t('Ready at the office')}</span>}
                  {r.status === 'PENDING' && <Button size="sm" variant="outline-danger" onClick={() => withdraw(r)}>{t('Withdraw')}</Button>}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {adding && <RequestDialog studentId={studentId} kinds={kinds} onHide={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {printing && <RequestPaper request={printing} onDone={() => setPrinting(null)} />}
    </Card>
  );
};

export const ParentRequests: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('Requests')}>{(child) => <FamilyRequests studentId={child.id} kinds={['GATE_PASS', 'CERTIFICATE']} />}</ChildPage>;
};

export const StudentRequests: React.FC = () => <OwnPage title="Requests">{(me) => <FamilyRequests studentId={me.id} kinds={['CERTIFICATE']} />}</OwnPage>;

/** The office checks the text of the certificate, or the gate pass, before it says yes. */
const ApproveDialog: React.FC<{ request: OfficeRequest; onHide: () => void; onDone: (approved: OfficeRequest, problem: string) => void }> = ({ request, onHide, onDone }) => {
  const { t } = useLang();
  const { money } = useSchool();
  const [text, setText] = useState('');
  const [comment, setComment] = useState('');
  const [deactivate, setDeactivate] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const draft = useLoad(async () => {
    const found = await requestService.draft(request.id);
    setText(found.text || '');
    return found;
  }, [request.id]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const approved = await requestService.decide(request.id, { approve: true, comment: comment.trim() || undefined, text });
      // The approval stands even when this fails, so the page says so
      const problem = deactivate ? await studentService.deactivateStudent(request.studentId).then(() => '', errorText) : '';
      onDone(approved, problem);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Modal show onHide={onHide} size="lg">
      <Form onSubmit={submit}>
        <Modal.Header closeButton><Modal.Title>{t('Approve the request of {name}', { name: request.studentName })}</Modal.Title></Modal.Header>
        <Modal.Body>
          {(error || draft.error) && <Alert variant="danger">{error || draft.error}</Alert>}
          <div className="mb-3"><What request={request} /></div>
          {!!draft.data?.unpaid && <Alert variant="warning">{t('Fees still open: {amount}', { amount: money(draft.data.unpaid) })}</Alert>}
          {request.kind === 'CERTIFICATE' && (draft.loading ? <Loading /> : (
            <Form.Group className="mb-3" controlId="certificateText">
              <Form.Label>{t('Text of the certificate')}</Form.Label>
              <Form.Control as="textarea" rows={9} required value={text} onChange={(e) => setText(e.target.value)} />
              <Form.Text className="text-muted">{t('Lines stand where a detail of the student is missing.')}</Form.Text>
            </Form.Group>
          ))}
          {draft.data?.leaving && (
            <Form.Check className="mb-3" id="deactivate" checked={deactivate} onChange={(e) => setDeactivate(e.target.checked)} label={t('The student leaves the school: switch the student and the login off')} />
          )}
          <Form.Group controlId="comment">
            <Form.Label>{t('Message to the family')}</Form.Label>
            <Form.Control value={comment} onChange={(e) => setComment(e.target.value)} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" variant="success" disabled={busy || !draft.data}>{t('Approve')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

/** The desk of the school office: what waits, and what was decided. */
export const Requests: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { today } = useSchool();
  const { data, loading, error, setError, reload } = useLoad(() => requestService.list(), [user?.schoolId]);
  const [tab, setTab] = useState('waiting');
  const [adding, setAdding] = useState(false);
  const [approving, setApproving] = useState<OfficeRequest | null>(null);
  const [rejecting, setRejecting] = useState<OfficeRequest | null>(null);
  const [leaving, setLeaving] = useState<OfficeRequest | null>(null);
  const [printing, setPrinting] = useState<OfficeRequest | null>(null);
  const all = data || [];
  const lists: Record<string, OfficeRequest[]> = {
    waiting: all.filter((r) => r.status === 'PENDING'),
    today: all.filter((r) => r.kind === 'GATE_PASS' && r.date === today && canPrint(r)),
    decided: all.filter((r) => r.status !== 'PENDING'),
  };
  const shown = lists[tab];
  const act = async (work: () => Promise<unknown>) => {
    try {
      await work();
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <Page
      title={t('Requests')}
      actions={<Button onClick={() => setAdding(true)}><i className="bi bi-plus-lg me-2"></i>{t('New request')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Nav variant="tabs" className="mb-3" activeKey={tab} onSelect={(k) => setTab(k!)}>
        {[['waiting', 'Waiting'], ['today', 'Gate passes today'], ['decided', 'Decided']].map(([key, label]) => (
          <Nav.Item key={key}><Nav.Link eventKey={key}>{t(label)} <Badge bg="secondary">{lists[key].length}</Badge></Nav.Link></Nav.Item>
        ))}
      </Nav>
      <Card className="border-0 shadow-sm">
        {shown.length === 0 ? <Empty icon="bi-check2-circle">{t('Nothing here')}</Empty> : (
          <Table responsive hover className="mb-0 align-middle">
            <thead><tr><th>{t('Student')}</th><th>{t('Request')}</th><th>{t('Asked by')}</th><th>{t('Status')}</th><th></th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.studentName}</strong><div className="small text-muted">{[r.className, r.admissionNumber].filter(Boolean).join(' • ')}</div></td>
                  <td><What request={r} /></td>
                  <td>{r.requestedByName || '-'}<div className="small text-muted">{formatDate(r.createdAt)}</div></td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="text-end text-nowrap">
                    {r.status === 'PENDING' && (
                      <>
                        <Button size="sm" variant="success" className="me-2" onClick={() => setApproving(r)}>{t('Approve')}</Button>
                        <Button size="sm" variant="outline-danger" onClick={() => setRejecting(r)}>{t('Reject')}</Button>
                      </>
                    )}
                    {r.kind === 'GATE_PASS' && r.status === 'APPROVED' && r.date === today && <Button size="sm" className="me-2" onClick={() => setLeaving(r)}>{t('Has left')}</Button>}
                    {canPrint(r) && <Button size="sm" variant="outline-secondary" onClick={() => setPrinting(r)}><i className="bi bi-printer me-1"></i>{t('Print')}</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      {adding && <RequestDialog kinds={['GATE_PASS', 'CERTIFICATE']} onHide={() => setAdding(false)} onSaved={() => { setAdding(false); setTab('waiting'); reload(); }} />}
      {approving && <ApproveDialog request={approving} onHide={() => setApproving(null)} onDone={(r, problem) => { setApproving(null); setPrinting(r); reload(); setError(problem); }} />}
      <ReasonDialog
        show={!!rejecting}
        title={t('Reject the request of {name}?', { name: rejecting?.studentName || '' })}
        onHide={() => setRejecting(null)}
        onConfirm={(comment) => {
          const { id } = rejecting!;
          setRejecting(null);
          act(() => requestService.decide(id, { approve: false, comment }));
        }}
      />
      <ConfirmDialog
        show={!!leaving}
        variant="primary"
        title={t('Has {name} left with {person}?', { name: leaving?.studentName || '', person: leaving?.pickupPerson || '' })}
        confirm={t('Yes, has left')}
        onHide={() => setLeaving(null)}
        onConfirm={() => {
          const { id } = leaving!;
          setLeaving(null);
          act(() => requestService.left(id));
        }}
      >
        {t('The parents are told.')}
      </ConfirmDialog>
      {printing && <RequestPaper request={printing} onDone={() => setPrinting(null)} />}
    </Page>
  );
};

/** For teachers: who of their classes leaves early, today and later. */
export const TeacherGatePasses: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { data, loading, error } = useLoad(() => requestService.gatePasses(), [user?.id]);
  return (
    <Page title={t('Gate passes')} error={error} loading={loading}>
      <Card className="border-0 shadow-sm">
        {!data?.length ? <Empty icon="bi-box-arrow-right">{t('Nobody leaves early')}</Empty> : (
          <Table responsive hover className="mb-0 align-middle">
            <thead><tr><th>{t('Student')}</th><th>{t('Request')}</th><th>{t('Status')}</th></tr></thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.studentName}</strong><div className="small text-muted">{r.className}</div></td>
                  <td><What request={r} /></td>
                  <td><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </Page>
  );
};
