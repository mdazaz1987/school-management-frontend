import React from 'react';
import { Link } from 'react-router-dom';
import { CorrectionApprovals } from '../components/CorrectionApprovals';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { Page } from '../components/Page';
import { useLang } from '../contexts/LangContext';
import { leaveService } from '../services/leaveService';

export const AdminApprovals: React.FC = () => {
  const { t } = useLang();
  return (
    <Page title={t('nav.approvals')}>
      <LeaveApprovals title={t('Leave of students')} service={leaveService.adminStudents} />
      <LeaveApprovals title={t('Leave of teachers')} service={leaveService.adminTeachers} />
      <CorrectionApprovals as="admin" />
      <Link to="/staff/leave">{t('Leave register and all leave of teachers')}</Link>
    </Page>
  );
};
