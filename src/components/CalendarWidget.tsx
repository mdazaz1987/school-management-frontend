import React from 'react';
import { Badge, Card, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { calendarService } from '../services/calendarService';
import { leaveDays } from './LeaveTable';

/** The next holidays and events of the school. */
export const CalendarWidget: React.FC<{ limit?: number }> = ({ limit = 5 }) => {
  const { t } = useLang();
  const { rules } = useSchool();
  const { data, loading, error } = useLoad(() => calendarService.upcoming(90, rules?.timezone), [rules?.timezone]);
  const events = data || [];

  return (
    <Card className="border-0 shadow-sm h-100">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <h5 className="mb-0">{t('Holidays and events')}</h5>
        <Link to="/holidays" className="small">{t('View all')}</Link>
      </Card.Header>
      {loading || error || events.length === 0 ? (
        <Card.Body className="text-center text-muted py-4">{loading ? t('Loading...') : error || t('Nothing planned')}</Card.Body>
      ) : (
        <ListGroup variant="flush">
          {events.slice(0, limit).map((e) => (
            <ListGroup.Item key={e.id} className="d-flex align-items-start">
              <i className={`bi ${e.type === 'HOLIDAY' ? 'bi-sun' : 'bi-calendar-event'} text-primary fs-5 me-3`}></i>
              <div className="flex-grow-1">
                <strong>{e.title}</strong>
                <div className="small text-muted">{leaveDays({ startDate: e.startDate, endDate: e.endDate || e.startDate })}</div>
                {e.description && <div className="small text-muted">{e.description}</div>}
              </div>
              <Badge bg={e.type === 'HOLIDAY' ? 'success' : 'info'}>{t(e.type === 'HOLIDAY' ? 'Holiday' : 'Event')}</Badge>
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}
    </Card>
  );
};
