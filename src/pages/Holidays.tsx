import React, { useState } from 'react';
import { Badge, Card, Form, ListGroup } from 'react-bootstrap';
import { leaveDays } from '../components/LeaveTable';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { calendarService } from '../services/calendarService';
import { readable } from '../utils/format';

export const Holidays: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { today, rules } = useSchool();
  const [past, setPast] = useState(false);
  const { data, loading, error } = useLoad(() => calendarService.list(), [user?.schoolId]);
  const events = (data || []).filter((e) => past || (e.endDate || e.startDate) >= today);

  return (
    <Page
      title={t('Holidays and events')}
      subtitle={!!rules?.weekendDays?.length && `${t('Weekly off')}: ${rules.weekendDays.map((d) => t(readable(d))).join(', ')}`}
      actions={<Form.Check type="switch" id="show-past" label={t('Show past ones')} checked={past} onChange={(e) => setPast(e.target.checked)} />}
      error={error}
      loading={loading}
    >
      <Card className="border-0 shadow-sm">
        {events.length === 0 ? <Empty icon="bi-calendar3">{t('Nothing planned')}</Empty> : (
          <ListGroup variant="flush">
            {events.map((e) => (
              <ListGroup.Item key={e.id} className="d-flex align-items-start">
                <i className={`bi ${e.type === 'HOLIDAY' ? 'bi-sun' : 'bi-calendar-event'} text-primary fs-4 me-3`}></i>
                <div className="flex-grow-1">
                  <strong>{e.title}</strong>
                  <div className="text-muted">{leaveDays({ startDate: e.startDate, endDate: e.endDate || e.startDate })}</div>
                  {e.description && <div className="small">{e.description}</div>}
                </div>
                <Badge bg={e.type === 'HOLIDAY' ? 'success' : 'info'}>{t(e.type === 'HOLIDAY' ? 'Holiday' : 'Event')}</Badge>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Card>
    </Page>
  );
};
