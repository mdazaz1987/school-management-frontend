import React, { useState } from 'react';
import { Alert, Button, Card } from 'react-bootstrap';
import { ChildPage } from '../components/ChildPage';
import { LeaveApprovals } from '../components/LeaveApprovals';
import { LeaveDialog } from '../components/LeaveDialog';
import { LeaveTable } from '../components/LeaveTable';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { leaveService } from '../services/leaveService';

const ChildLeave: React.FC<{ childId: string }> = ({ childId }) => {
  const { t } = useLang();
  const { data, error, setError, reload } = useLoad(() => leaveService.parent.history(childId), [childId]);
  const [applying, setApplying] = useState(false);

  const cancel = async (id: string) => {
    try {
      await leaveService.parent.cancel(id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <>
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      <LeaveApprovals title={t('Waiting for you')} service={leaveService.parent} onDecided={reload} hideWhenEmpty />
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <h5 className="mb-0">{t('Leave requests')}</h5>
          <Button size="sm" onClick={() => setApplying(true)}><i className="bi bi-plus-lg me-1"></i>{t('Apply for Leave')}</Button>
        </Card.Header>
        <LeaveTable leaves={data || []} onCancel={(l) => cancel(l.id)} />
      </Card>
      <LeaveDialog
        show={applying}
        onHide={() => setApplying(false)}
        onApply={(request) => leaveService.parent.apply({ ...request, studentId: childId })}
        onDone={() => {
          setApplying(false);
          reload();
        }}
        note={t('The class teacher or the school office decides about it.')}
      />
    </>
  );
};

export const ParentLeave: React.FC = () => {
  const { t } = useLang();
  return <ChildPage title={t('Leave')}>{(child) => <ChildLeave childId={child.id} />}</ChildPage>;
};
