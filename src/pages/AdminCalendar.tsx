import React, { useState } from 'react';
import { Alert, Button, Card, Form, Modal, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { CalendarBadge } from '../components/CalendarParts';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useFields } from '../components/Fields';
import { leaveDays } from '../components/LeaveTable';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { CalendarEntry, CalendarEvent, CalendarEventInput, calendarService, isFromSettings } from '../services/calendarService';

/** Exams are listed here, but changed on their own page. */
const isOwn = (x: CalendarEntry): x is CalendarEvent => x.type !== 'EXAM';

type Draft = CalendarEventInput & { id?: string };

export const AdminCalendar: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { today, reload: reloadSchool } = useSchool();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<CalendarEvent | null>(null);
  const [formError, setFormError] = useState('');
  const { data, loading, error, setError, reload } = useLoad(() => calendarService.all(true), [user?.schoolId]);
  const { input, select } = useFields(draft || ({} as Draft), (part) => setDraft((d) => d && { ...d, ...part }));

  const edit = (d: Draft) => {
    setFormError('');
    setDraft(d);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { id, title, type, startDate, endDate, description } = draft;
    try {
      const event = { title, type, startDate, endDate: endDate || undefined, description };
      await (id ? calendarService.update(id, event) : calendarService.create(event));
      setDraft(null);
      reload();
      reloadSchool(); // holidays count in the attendance and the timetable
    } catch (err) {
      setFormError(errorText(err));
    }
  };
  const remove = async () => {
    if (!deleting) return;
    setDeleting(null);
    try {
      await calendarService.remove(deleting.id);
      reload();
      reloadSchool();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('School calendar')}
      subtitle={t('Attendance is not taken on holidays.')}
      actions={<Button onClick={() => edit({ title: '', type: 'HOLIDAY', startDate: today })}><i className="bi bi-plus-lg me-2"></i>{t('Add')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Card className="border-0 shadow-sm">
        {!data?.length ? <Empty icon="bi-calendar3">{t('Nothing planned')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Title')}</th><th>{t('Date')}</th><th>{t('Type')}</th><th></th></tr></thead>
            <tbody>
              {data.map((x) => (
                <tr key={x.id} className={(x.endDate || x.startDate) < today ? 'opacity-50' : ''}>
                  <td><strong>{x.title}</strong>{x.description && <div className="small text-muted">{x.description}</div>}</td>
                  <td>{leaveDays({ startDate: x.startDate, endDate: x.endDate || x.startDate })}</td>
                  <td><CalendarBadge type={x.type} /></td>
                  <td className="text-end text-nowrap">
                    {!isOwn(x) ? <Link to="/exams">{t('Exams')}</Link> : isFromSettings(x) ? <Link to="/settings?tab=days">{t('Change in Settings')}</Link> : (
                      <>
                        <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => edit(x)}><i className="bi bi-pencil"></i></Button>
                        <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(x)}><i className="bi bi-trash"></i></Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>

      <Modal show={!!draft} onHide={() => setDraft(null)}>
        <Form onSubmit={save}>
          <Modal.Header closeButton><Modal.Title>{t(draft?.id ? 'Edit' : 'Add')}</Modal.Title></Modal.Header>
          <Modal.Body>
            {formError && <Alert variant="danger">{formError}</Alert>}
            <Row>
              {input('title', 'Title', { md: 12, required: true })}
              {select('type', 'Type', [{ value: 'HOLIDAY', label: 'Holiday' }, { value: 'EVENT', label: 'Event' }], { md: 12 })}
              {input('startDate', 'First day', { type: 'date', required: true })}
              {input('endDate', 'Last day', { type: 'date', min: draft?.startDate, hint: 'Leave empty for one day.' })}
              {input('description', 'Description', { md: 12, rows: 2 })}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setDraft(null)}>{t('Cancel')}</Button>
            <Button type="submit">{t('Save')}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <ConfirmDialog show={!!deleting} title={t('Delete "{name}"?', { name: deleting?.title || '' })} confirm={t('Delete')} onHide={() => setDeleting(null)} onConfirm={remove} />
    </Page>
  );
};
