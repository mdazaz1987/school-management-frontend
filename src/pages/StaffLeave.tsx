import React, { useState } from 'react';
import { Alert, Card, Form } from 'react-bootstrap';
import { ListTable } from '../components/ListTable';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { LeaveTable } from '../components/LeaveTable';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { Leave, leaveService } from '../services/leaveService';
import { readable } from '../utils/format';

const STATUSES = ['PENDING_PRINCIPAL', 'PRINCIPAL_APPROVED', 'ADMIN_APPROVED', 'PRINCIPAL_REJECTED', 'ADMIN_REJECTED', 'CANCELLED'];

/** Every request of the teachers. The office says for other leave whether it costs salary. */
const AllLeave: React.FC<{ version: number; onChanged: () => void }> = ({ version, onChanged }) => {
  const { t } = useLang();
  const [status, setStatus] = useState('');
  const { data, error, setError, reload } = useLoad(() => leaveService.adminTeachers.all(status), [status, version]);
  const setPaid = async (leave: Leave, paid: boolean) => {
    try {
      await leaveService.adminTeachers.setPaid(leave.id, paid);
      reload();
      onChanged();
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <Card className="border-0 shadow-sm">
      <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h5 className="mb-0">{t('All leave of teachers')}</h5>
          <small className="text-muted">{t('Privilege and sick leave are paid. Other leave is without pay unless you switch pay on, for example for a training.')}</small>
        </div>
        <Form.Select size="sm" aria-label={t('Status')} style={{ maxWidth: 220 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t('All')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(readable(s))}</option>)}
        </Form.Select>
      </Card.Header>
      {error && <Alert variant="danger" className="m-3">{error}</Alert>}
      <LeaveTable leaves={data || []} showName onSetPaid={setPaid} />
    </Card>
  );
};

/** Who has taken how much leave, for the office, HR and the principal. The principal decides under Approvals. */
export const StaffLeave: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const decides = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'HR');
  const [version, setVersion] = useState(0);
  const { data, loading, error, reload } = useLoad(leaveService.register, [user?.schoolId]);
  const used = (days: number, allowed = 0) => (
    <>
      {days} / {allowed}
      <div className={`small ${days >= allowed ? 'text-danger' : 'text-muted'}`}>{t('{days} left', { days: Math.max(0, allowed - days) })}</div>
    </>
  );
  return (
    <Page title={t('Leave of teachers')} error={error} loading={loading && !data}>
      {decides && <LeaveApprovals title={t('Waiting for a decision')} service={leaveService.adminTeachers} hideWhenEmpty onDecided={() => { reload(); setVersion((v) => v + 1); }} />}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white">
          <h5 className="mb-0">{t('Leave register')}</h5>
          <small className="text-muted">{t('Working days of approved leave in the academic year {year}.', { year: rules?.academicYear || '' })}</small>
        </Card.Header>
        {!data?.length ? <Empty icon="bi-person-badge">{t('No teachers')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Teacher')}</th><th>{t('Privilege Leave')}</th><th>{t('Sick Leave')}</th><th>{t('Other leave with pay')}</th><th>{t('Without pay')}</th><th>{t('Waiting')}</th></tr></thead>
            <tbody>
              {data.map((x) => (
                <tr key={x.teacherId}>
                  <td><strong>{x.teacherName}</strong><div className="small text-muted">{x.employeeId}</div></td>
                  <td>{used(x.privilege, rules?.privilegeLeavePerYear)}</td>
                  <td>{used(x.sick, rules?.sickLeavePerYear)}</td>
                  <td>{x.other}</td>
                  <td className={x.unpaid ? 'text-danger fw-bold' : ''}>{x.unpaid}</td>
                  <td>{x.waiting || ''}</td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
      {decides && <AllLeave version={version} onChanged={reload} />}
    </Page>
  );
};
