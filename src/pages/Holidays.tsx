import React, { useState } from 'react';
import { Card, Form, ListGroup } from 'react-bootstrap';
import { CalendarBadge, CalendarIcon } from '../components/CalendarParts';
import { leaveDays } from '../components/LeaveTable';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { CalendarEntry, calendarService } from '../services/calendarService';
import { parseDate, readable } from '../utils/format';

/** The school calendar: holidays, events and exams in one list. */
export const Holidays: React.FC = () => {
  const { user, hasRole } = useAuth();
  // The accountant and the receptionist have nothing to do with exams
  const seesExams = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'TEACHER', 'STUDENT', 'PARENT');
  const { t } = useLang();
  const { today, rules } = useSchool();
  const [past, setPast] = useState(false);
  const [type, setType] = useState<CalendarEntry['type'] | ''>('');
  const { data, loading, error } = useLoad(() => calendarService.all(seesExams), [user?.schoolId, seesExams]);
  const events = (data || []).filter((e) => (past || (e.endDate || e.startDate) >= today) && (!type || e.type === type));
  const months = Array.from(new Set(events.map((e) => e.startDate.slice(0, 7))));

  return (
    <Page
      title={t('School calendar')}
      subtitle={!!rules?.weekendDays?.length && `${t('Weekly off')}: ${rules.weekendDays.map((d) => t(readable(d))).join(', ')}`}
      actions={<Form.Check type="switch" id="show-past" label={t('Show past ones')} checked={past} onChange={(e) => setPast(e.target.checked)} />}
      error={error}
      loading={loading}
    >
      <Form.Select className="mb-3" style={{ maxWidth: 240 }} aria-label={t('Type')} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
        <option value="">{t('All')}</option>
        <option value="HOLIDAY">{t('Holidays')}</option>
        <option value="EVENT">{t('Events')}</option>
        {seesExams && <option value="EXAM">{t('Exams')}</option>}
      </Form.Select>
      {events.length === 0 && <Card className="border-0 shadow-sm"><Empty icon="bi-calendar3">{t('Nothing planned')}</Empty></Card>}
      {months.map((month) => (
        <Card key={month} className="border-0 shadow-sm mb-3">
          <Card.Header className="bg-white"><h5 className="mb-0">{parseDate(`${month}-01`)?.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h5></Card.Header>
          <ListGroup variant="flush">
            {events.filter((e) => e.startDate.startsWith(month)).map((e) => (
              <ListGroup.Item key={e.id} className="d-flex align-items-start">
                <CalendarIcon type={e.type} />
                <div className="flex-grow-1">
                  <strong>{e.title}</strong>
                  <div className="text-muted">{leaveDays({ startDate: e.startDate, endDate: e.endDate || e.startDate })}</div>
                  {e.description && <div className="small">{e.description}</div>}
                </div>
                <CalendarBadge type={e.type} />
              </ListGroup.Item>
            ))}
          </ListGroup>
        </Card>
      ))}
    </Page>
  );
};
