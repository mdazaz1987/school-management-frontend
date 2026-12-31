import React from 'react';
import { Alert, Badge, Card, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { correctionService } from '../services/correctionService';
import { feeAccountsService } from '../services/feeAccountsService';
import { feeService } from '../services/feeService';
import { requestService } from '../services/requestService';
import { cancelRequests, sumOf } from '../utils/feeAccounts';
import { pageIsOn } from '../utils/features';

/** What the school admin has to decide or follow up, each line with the page where it is done. Nothing shows when all is done. */
export const WaitingCard: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { money, rules } = useSchool();
  const withRequests = pageIsOn(rules, '/requests');
  const { data, error } = useLoad(async () => {
    const [requests, corrections, fees, late] = await Promise.all([
      withRequests ? requestService.list() : [],
      correctionService.pending('admin'),
      feeService.list(),
      feeAccountsService.defaulters(),
    ]);
    return { requests: requests.filter((r) => r.status === 'PENDING').length, corrections: corrections.length, cancel: cancelRequests(fees), late };
  }, [user?.schoolId, withRequests]);

  if (error) return <Alert variant="danger">{t(error)}</Alert>;
  if (!data) return null;
  const lines = [
    { label: 'Gate passes and certificates to decide', icon: 'bi-inbox', to: '/requests', count: data.requests },
    { label: 'Attendance corrections', icon: 'bi-calendar-check', to: '/admin/approvals', count: data.corrections },
    { label: 'Payments to cancel', icon: 'bi-receipt-cutoff', to: data.cancel.length === 1 ? `/fees/${data.cancel[0].fee.id}/receipt` : '/fees', count: data.cancel.length },
    { label: 'Students late with the fees', icon: 'bi-cash-coin', to: '/fees/defaulters', count: data.late.length, hint: money(sumOf(data.late, (s) => s.amount + s.fine)) },
  ].filter((l) => l.count > 0);
  if (!lines.length) return null;

  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header className="bg-white"><h5 className="mb-0">{t('Waiting for you')}</h5></Card.Header>
      <ListGroup variant="flush">
        {lines.map((l) => (
          <ListGroup.Item key={l.label} action as={Link} to={l.to} className="d-flex align-items-center gap-2 py-3">
            <i className={`bi ${l.icon} text-primary fs-5`}></i>
            <span className="flex-grow-1">{t(l.label)}{l.hint && <span className="text-muted"> • {l.hint}</span>}</span>
            <Badge bg="danger" pill>{l.count}</Badge>
          </ListGroup.Item>
        ))}
      </ListGroup>
    </Card>
  );
};
