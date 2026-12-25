import React from 'react';
import { CorrectionApprovals } from '../components/CorrectionApprovals';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { leaveService } from '../services/leaveService';
import { teacherService } from '../services/teacherService';

export const TeacherApprovals: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { data: profile, loading, error } = useLoad(() => teacherService.getMyProfile(), [user?.id]);
  return (
    <Page title={t('nav.approvals')} error={error} loading={loading}>
      <LeaveApprovals title={t('Leave of students')} service={leaveService.classTeacher} />
      <CorrectionApprovals as="teacher" />
      {profile?.principal && <LeaveApprovals title={t('Leave of teachers')} service={leaveService.principal} />}
    </Page>
  );
};
