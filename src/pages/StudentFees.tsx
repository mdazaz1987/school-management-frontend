import React from 'react';
import { FeeOverview } from '../components/FeeOverview';
import { Page } from '../components/Page';
import { StudentFacilities } from '../components/StudentFacilities';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { studentService } from '../services/studentService';

export const StudentFees: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { data, loading, error } = useLoad(() => studentService.getMe(), [user?.id]);
  return (
    <Page title={t('nav.fees')} error={error} loading={loading}>
      {data && <><FeeOverview studentId={data.id} /><div className="mt-4"><StudentFacilities studentId={data.id} /></div></>}
    </Page>
  );
};
