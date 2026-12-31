import React, { useState } from 'react';
import { Badge, Button, Card, Col, Form, Modal, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Empty, Page } from '../components/Page';
import { TimetableGrid } from '../components/TimetableGrid';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { timetableService } from '../services/timetableService';
import { Timetable } from '../types';
import { classChoices, classLabel } from '../utils/format';

export const TimetableList: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [classId, setClassId] = useState('');
  const [shown, setShown] = useState<Timetable | null>(null);
  const [deleting, setDeleting] = useState<Timetable | null>(null);
  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [timetables, classes] = await Promise.all([timetableService.list({ schoolId: user?.schoolId }), classService.getAllClasses()]);
    return { timetables, classes };
  }, [user?.schoolId]);

  const nameOf = (x: Timetable | null) => classLabel(data?.classes.find((c) => c.id === x?.classId)) || '-';
  const list = (data?.timetables || [])
    .filter((x) => !classId || x.classId === classId)
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b), undefined, { numeric: true }) || Number(b.isActive) - Number(a.isActive));
  const run = async (action: () => Promise<any>) => {
    try {
      await action();
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('nav.timetable')}
      actions={office && <Button onClick={() => navigate('/timetable/new')}><i className="bi bi-plus-lg me-2"></i>{t('New timetable')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Row className="mb-3">
        <Col md={4}>
          <Form.Select aria-label={t('Class')} value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">{t('All classes')}</option>
            {classChoices(data?.classes).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Form.Select>
        </Col>
      </Row>
      <Card className="border-0 shadow-sm">
        {list.length === 0 ? <Empty icon="bi-calendar3">{t('No timetables yet')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Class')}</th><th data-minor>{t('Academic year')}</th><th>{t('Lessons')}</th><th>{t('Status')}</th><th></th></tr></thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id}>
                  <td><strong>{nameOf(x)}</strong></td>
                  <td>{[x.academicYear, x.term].filter(Boolean).join(' • ') || '-'}</td>
                  <td>{x.entries.filter((e) => !['BREAK', 'LUNCH'].includes(e.periodType)).length}</td>
                  <td><Badge bg={x.isActive ? 'success' : 'secondary'}>{t(x.isActive ? 'In use' : 'Not in use')}</Badge></td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="outline-primary" className="me-2" onClick={() => setShown(x)}>{t('Show')}</Button>
                    {office && <>
                      <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => navigate(`/timetable/${x.id}/edit`)}><i className="bi bi-pencil"></i></Button>
                      <Button size="sm" variant="outline-secondary" className="me-2" onClick={() => run(() => timetableService.toggleActive(x.id))}>{t(x.isActive ? 'Deactivate' : 'Activate')}</Button>
                      <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(x)}><i className="bi bi-trash"></i></Button>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
      <Modal show={!!shown} onHide={() => setShown(null)} size="xl">
        <Modal.Header closeButton><Modal.Title>{nameOf(shown)}</Modal.Title></Modal.Header>
        <Modal.Body>{shown && <TimetableGrid entries={shown.entries} />}</Modal.Body>
      </Modal>
      <ConfirmDialog
        show={!!deleting}
        title={t('Delete the timetable of {name}?', { name: nameOf(deleting) })}
        confirm={t('Delete')}
        onHide={() => setDeleting(null)}
        onConfirm={() => {
          const id = deleting!.id;
          setDeleting(null);
          run(() => timetableService.remove(id));
        }}
      >
        {t('This cannot be undone.')}
      </ConfirmDialog>
    </Page>
  );
};
