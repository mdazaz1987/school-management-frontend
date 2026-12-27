import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { Leave } from '../services/leaveService';
import { readable } from '../utils/format';
import { HalfDay, leaveDays, LeaveFile } from './LeaveTable';
import { Empty, Loading } from './Page';
import { ReasonDialog } from './ReasonDialog';

interface LeaveApprovalsProps {
  title: string;
  service: {
    pending: () => Promise<Leave[]>;
    approve: (id: string, comments?: string) => Promise<unknown>;
    reject: (id: string, reason: string) => Promise<unknown>;
  };
  onDecided?: () => void;
  hideWhenEmpty?: boolean;
}

/** Leave requests that wait for a yes or no: for parents, class teachers, the principal and the office. */
export const LeaveApprovals: React.FC<LeaveApprovalsProps> = ({ title, service, onDecided, hideWhenEmpty }) => {
  const { t } = useLang();
  const { data, loading, error, setError, reload } = useLoad(() => service.pending(), [service]);
  const [rejecting, setRejecting] = useState<Leave | null>(null);
  const [busy, setBusy] = useState(false);
  const leaves = data || [];

  const decide = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      onDecided?.();
      await reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (hideWhenEmpty && !error && leaves.length === 0) return null;
  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <h5 className="mb-0">{title}</h5>
        <Badge bg="secondary">{leaves.length}</Badge>
      </Card.Header>
      {error && <Alert variant="danger" className="m-3">{error}</Alert>}
      {loading && !data ? <Loading /> : leaves.length === 0 ? (
        <Empty icon="bi-check2-circle">{t('Nothing is waiting')}</Empty>
      ) : (
        <Table responsive hover className="mb-0 align-middle">
          <thead><tr><th>{t('Name')}</th><th>{t('Days')}</th><th>{t('Leave Type')}</th><th>{t('Reason')}</th><th></th></tr></thead>
          <tbody>
            {leaves.map((l) => (
              <tr key={l.id}>
                <td>
                  <strong>{l.studentName || l.teacherName}</strong>
                  {l.className && <div className="small text-muted">{l.className}</div>}
                </td>
                <td className="text-nowrap">{leaveDays(l)}<HalfDay leave={l} /></td>
                <td>{t(readable(l.leaveType))}</td>
                <td>{l.reason}<LeaveFile leave={l} /></td>
                <td className="text-end text-nowrap">
                  <Button size="sm" variant="success" className="me-2" disabled={busy} onClick={() => decide(() => service.approve(l.id))}>{t('Approve')}</Button>
                  <Button size="sm" variant="outline-danger" disabled={busy} onClick={() => setRejecting(l)}>{t('Reject')}</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <ReasonDialog
        show={!!rejecting}
        title={t('Reject the leave of {name}?', { name: rejecting?.studentName || rejecting?.teacherName || '' })}
        onHide={() => setRejecting(null)}
        onConfirm={(reason) => {
          const id = rejecting!.id;
          setRejecting(null);
          decide(() => service.reject(id, reason));
        }}
      />
    </Card>
  );
};
