import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Modal, Row } from 'react-bootstrap';
import { ListTable } from '../components/ListTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Credential, CredentialsModal } from '../components/CredentialsModal';
import { useFields } from '../components/Fields';
import { Empty, Page } from '../components/Page';
import { Pager } from '../components/Pager';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { adminService, UserAccount, UserAccountInput } from '../services/adminService';
import { errorText } from '../services/api';
import { UserRole } from '../types';
import { fullName, readable } from '../utils/format';

const FILTERS = ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'RECEPTIONIST', 'HR', 'TEACHER', 'STUDENT', 'PARENT'];
/** Only another super admin may change the account of a super admin. */
const isSuper = (u: UserAccount) => (u.roles?.length ? u.roles : [u.role]).some((r) => r === 'SUPER_ADMIN');
type Draft = UserAccountInput & { id?: string; parent?: boolean };
const isParent = (u: UserAccount) => (u.roles?.length ? u.roles : [u.role]).includes('PARENT');

export const UserAccounts: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const [role, setRole] = useState('');
  const [page, setPage] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState<UserAccount | null>(null);
  const [deleting, setDeleting] = useState<UserAccount | null>(null);
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const { data, loading, error, setError, reload } = useLoad(
    () => adminService.listUsers({ page, size: 25, role: role || undefined }), [page, role, user?.schoolId]);
  const { input, select } = useFields(draft || ({} as Draft), (part) => setDraft((d) => d && { ...d, ...part }));
  // Students and teachers get their login with their record, so that the two belong together
  const newRoles: UserRole[] = hasRole('SUPER_ADMIN') ? ['ADMIN', 'ACCOUNTANT', 'RECEPTIONIST', 'HR', 'SUPER_ADMIN', 'PARENT'] : ['ADMIN', 'ACCOUNTANT', 'RECEPTIONIST', 'HR', 'PARENT'];

  const run = async (action: () => Promise<any>) => {
    try {
      await action();
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { id, parent: _, ...values } = draft;
    setBusy(true);
    setFormError('');
    try {
      if (id) {
        await adminService.updateUser(id, { firstName: values.firstName, lastName: values.lastName, email: values.email, phone: values.phone });
      } else {
        await adminService.createUser({ ...values, schoolId: user?.schoolId });
      }
      setDraft(null);
      reload();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  const reset = async () => {
    if (!resetting) return;
    const account = resetting;
    setResetting(null);
    await run(async () => {
      const result = await adminService.resetPassword(account.id);
      setCredentials([{ name: fullName(account), email: account.email || (account.loginMobile || result.admissionNumber ? undefined : account.username), mobile: account.loginMobile, admissionNumber: result.admissionNumber, role: account.role, password: result.temporaryPassword, emailed: result.emailed }]);
    });
  };

  const parent = draft?.id ? draft.parent : draft?.role === 'PARENT';

  return (
    <Page
      title={t('User accounts')}
      actions={
        <Button onClick={() => { setFormError(''); setDraft({ firstName: '', lastName: '', email: '', phone: '', role: 'ADMIN', password: '' }); }}>
          <i className="bi bi-person-plus me-2"></i>{t('New account')}
        </Button>
      }
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Row className="mb-3">
        <Col md={4}>
          <Form.Select aria-label={t('Role')} value={role} onChange={(e) => { setRole(e.target.value); setPage(0); }}>
            <option value="">{t('All roles')}</option>
            {FILTERS.map((r) => <option key={r} value={r}>{t(readable(r))}</option>)}
          </Form.Select>
        </Col>
      </Row>
      <Card className="border-0 shadow-sm">
        {!data?.content.length ? <Empty icon="bi-people">{t('Nobody found')}</Empty> : (
          <>
            <ListTable>
              <thead><tr><th>{t('Name')}</th><th>{t('Signs in with')}</th><th>{t('Role')}</th><th>{t('Status')}</th><th></th></tr></thead>
              <tbody>
                {data.content.map((u) => (
                  <tr key={u.id}>
                    <td>{fullName(u) || u.fullName || '-'}</td>
                    <td>{[u.loginMobile, u.email].filter(Boolean).map((n) => <div key={n}>{n}</div>)}{!u.loginMobile && !u.email && u.username}</td>
                    <td>{(u.roles?.length ? u.roles : [u.role]).map((r) => t(readable(r))).join(', ')}</td>
                    <td><Badge bg={u.active ? 'success' : 'secondary'}>{t(u.active ? 'Active' : 'Inactive')}</Badge>{u.signInClosed && <div className="small text-muted">{t('Switched off: the login of the student is used')}</div>}</td>
                    <td className="text-end text-nowrap">
                      {u.id === user?.id ? <span className="text-muted">{t('You')}</span> : isSuper(u) && !hasRole('SUPER_ADMIN') ? null : (
                        <>
                          {!u.signInClosed && <Button size="sm" variant="outline-primary" className="me-2" onClick={() => setResetting(u)}>{t('New password')}</Button>}
                          <Button size="sm" variant="outline-secondary" className="me-2" onClick={() => run(() => adminService.setUserActive(u.id, !u.active))}>{t(u.active ? 'Deactivate' : 'Activate')}</Button>
                          <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => { setFormError(''); setDraft({ id: u.id, firstName: u.firstName, lastName: u.lastName, email: u.email, phone: u.loginMobile || u.phone, role: u.role, parent: isParent(u) }); }}><i className="bi bi-pencil"></i></Button>
                          <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(u)}><i className="bi bi-trash"></i></Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </ListTable>
            <Pager page={page} pages={data.totalPages} onChange={setPage} />
          </>
        )}
      </Card>

      <Modal show={!!draft} onHide={() => setDraft(null)}>
        <Form onSubmit={save}>
          <Modal.Header closeButton><Modal.Title>{t(draft?.id ? 'Edit' : 'New account')}</Modal.Title></Modal.Header>
          <Modal.Body>
            {formError && <Alert variant="danger">{formError}</Alert>}
            {!draft?.id && <p className="text-muted small">{t('Students and teachers get their login when they are added under Students and Teachers.')}</p>}
            <Row>
              {input('firstName', 'First name', { required: true })}
              {input('lastName', 'Last name', { required: true })}
              {input('email', 'Email', draft?.role === 'STUDENT'
                ? { type: 'email', hint: 'Can stay empty. The student can always sign in with the admission number.' }
                : { type: 'email', required: !(parent && draft?.phone?.trim()) })}
              {parent ? input('phone', 'Mobile number', { type: 'tel', required: !draft?.email?.trim(), hint: 'The parent can sign in with it.' })
                : input('phone', 'Phone', { type: 'tel' })}
              {!draft?.id && select('role', 'Role', newRoles.map((r) => ({ value: r, label: readable(r) })), { required: true })}
              {!draft?.id && draft?.role === 'ACCOUNTANT' && <p className="text-muted small">{t('An accountant adds fees, takes payments and prints receipts, and sees nothing else of the school.')}</p>}
              {!draft?.id && draft?.role === 'RECEPTIONIST' && <p className="text-muted small">{t('A receptionist admits students and keeps their details and documents, and sees no marks, attendance or fees.')}</p>}
              {!draft?.id && draft?.role === 'HR' && <p className="text-muted small">{t('HR decides about the leave of teachers and records their salaries, and sees nothing of the students or fees.')}</p>}
              {!draft?.id && input('password', 'First password', { type: 'password', required: true, minLength: 8, hint: 'At least 8 characters.' })}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setDraft(null)}>{t('Cancel')}</Button>
            <Button type="submit" disabled={busy}>{busy ? t('Saving...') : t('Save')}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <ConfirmDialog show={!!resetting} variant="primary" title={t('New password for {name}?', { name: fullName(resetting) })} confirm={t('Make a new password')} onHide={() => setResetting(null)} onConfirm={reset}>
        {t('The old password stops working at once.')}{resetting?.role === 'STUDENT' && ` ${t('The student ID (admission number) becomes the password again.')}`}
      </ConfirmDialog>
      <ConfirmDialog
        show={!!deleting}
        title={t('Delete "{name}"?', { name: fullName(deleting) })}
        confirm={t('Delete')}
        onHide={() => setDeleting(null)}
        onConfirm={() => {
          const id = deleting!.id;
          setDeleting(null);
          run(() => adminService.deleteUser(id));
        }}
      >
        {t('This cannot be undone. To block a login for a while, deactivate it.')}
      </ConfirmDialog>
      <CredentialsModal show={credentials.length > 0} onHide={() => setCredentials([])} credentials={credentials} />
    </Page>
  );
};
