import React from 'react';
import { Alert, Badge, Button, Card, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { correctionService } from '../services/correctionService';
import { formatDate } from '../utils/format';
import { Empty, Loading } from './Page';
import { StatusBadge } from './StatusBadge';

/** Requests of students and parents to correct a day of attendance. */
export const CorrectionApprovals: React.FC<{ as: 'teacher' | 'admin' }> = ({ as }) => {
  const { t } = useLang();
  const { data, loading, error, setError, reload } = useLoad(() => correctionService.pending(as), [as]);

  const decide = async (id: string, approve: boolean) => {
    try {
      await correctionService.decide(as, id, approve);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <h5 className="mb-0">{t('Attendance corrections')}</h5>
        <Badge bg="secondary">{data?.length || 0}</Badge>
      </Card.Header>
      {error && <Alert variant="danger" className="m-3">{error}</Alert>}
      {loading && !data ? <Loading /> : !data?.length ? (
        <Empty icon="bi-check2-circle">{t('Nothing is waiting')}</Empty>
      ) : (
        <Table responsive hover className="mb-0 align-middle">
          <thead><tr><th>{t('Name')}</th><th>{t('Date')}</th><th>{t('Marked as')}</th><th>{t('Should be')}</th><th>{t('Reason')}</th><th></th></tr></thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.studentName}</strong></td>
                <td>{formatDate(c.date)}</td>
                <td><StatusBadge status={c.currentStatus} /></td>
                <td><StatusBadge status={c.desiredStatus} /></td>
                <td>{c.reason}</td>
                <td className="text-end text-nowrap">
                  <Button size="sm" variant="success" className="me-2" onClick={() => decide(c.id, true)}>{t('Approve')}</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => decide(c.id, false)}>{t('Reject')}</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
};
