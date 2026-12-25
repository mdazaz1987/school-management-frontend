import React, { useState } from 'react';
import { Alert, Card, Form } from 'react-bootstrap';
import { CorrectionApprovals } from '../components/CorrectionApprovals';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { LeaveTable } from '../components/LeaveTable';
import { Page } from '../components/Page';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { leaveService } from '../services/leaveService';
import { readable } from '../utils/format';

const STATUSES = ['PENDING_PRINCIPAL', 'PRINCIPAL_APPROVED', 'ADMIN_APPROVED', 'PRINCIPAL_REJECTED', 'ADMIN_REJECTED', 'CANCELLED'];

export const AdminApprovals: React.FC = () => {
  const { t } = useLang();
  const [status, setStatus] = useState('');
  const { data, error, reload } = useLoad(() => leaveService.adminTeachers.all(status), [status]);
  return (
    <Page title={t('nav.approvals')}>
      <LeaveApprovals title={t('Leave of students')} service={leaveService.adminStudents} />
      <LeaveApprovals title={t('Leave of teachers')} service={leaveService.adminTeachers} onDecided={reload} />
      <CorrectionApprovals as="admin" />
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h5 className="mb-0">{t('All leave of teachers')}</h5>
          <Form.Select size="sm" aria-label={t('Status')} style={{ maxWidth: 220 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{t('All')}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(readable(s))}</option>)}
          </Form.Select>
        </Card.Header>
        {error ? <Alert variant="danger" className="m-3">{error}</Alert> : <LeaveTable leaves={data || []} showName />}
      </Card>
    </Page>
  );
};
