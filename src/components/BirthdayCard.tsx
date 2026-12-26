import React from 'react';
import { Badge, Card, ListGroup } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import apiService from '../services/api';
import { formatDate } from '../utils/format';

interface Birthday {
  studentId: string;
  name: string;
  className?: string;
  date: string;
  today: boolean;
}

/** Birthdays of the next seven days, for the staff. Nothing shows in a week without any. */
export const BirthdayCard: React.FC<{ schoolId?: string }> = ({ schoolId }) => {
  const { t } = useLang();
  const { data } = useLoad(() => apiService.get<Birthday[]>('/birthdays'), [schoolId]);
  if (!data?.length) return null;

  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header className="bg-white"><h5 className="mb-0"><i className="bi bi-gift me-2"></i>{t('Birthdays this week')}</h5></Card.Header>
      <ListGroup variant="flush" style={{ maxHeight: 260, overflowY: 'auto' }}>
        {data.map((b) => (
          <ListGroup.Item key={b.studentId} className="d-flex justify-content-between align-items-center">
            <div><strong>{b.name}</strong> <span className="text-muted">{b.className}</span></div>
            {b.today ? <Badge bg="success">{t('Today')}</Badge> : <span className="small text-muted">{formatDate(b.date)}</span>}
          </ListGroup.Item>
        ))}
      </ListGroup>
    </Card>
  );
};
