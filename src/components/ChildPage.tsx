import React from 'react';
import { Form } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { parentService } from '../services/parentService';
import { Student } from '../types';
import { fullName } from '../utils/format';
import { Empty, Page } from './Page';

/** A page about one child of the parent. The child is in the address, so links can point to it. */
export const ChildPage: React.FC<{ title: string; children: (child: Student) => React.ReactNode }> = ({ title, children }) => {
  const { user } = useAuth();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const { data, loading, error } = useLoad(() => parentService.getMyChildren(), [user?.id]);
  const all = data || [];
  const child = all.find((c) => c.id === params.get('child')) || all[0];

  return (
    <Page
      title={title}
      subtitle={child && `${fullName(child)}${child.className ? ` • ${child.className}` : ''}`}
      actions={all.length > 1 && (
        <Form.Select aria-label={t('Child')} value={child?.id} onChange={(e) => setParams({ child: e.target.value }, { replace: true })}>
          {all.map((c) => <option key={c.id} value={c.id}>{fullName(c)}</option>)}
        </Form.Select>
      )}
      error={error}
      loading={loading}
    >
      {child ? <React.Fragment key={child.id}>{children(child)}</React.Fragment> : (
        !error && <Empty icon="bi-people">{t('No child is linked to your account. Ask the school office to link it.')}</Empty>
      )}
    </Page>
  );
};
