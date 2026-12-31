import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Form } from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { ClassChooser } from '../components/ClassChooser';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Empty, Page } from '../components/Page';
import { TidyNames } from '../components/TidyNames';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { teacherService } from '../services/teacherService';
import { SchoolClass } from '../types';
import { classLabel, fullName, readable } from '../utils/format';

export const ClassList: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { money } = useSchool();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [choosing, setChoosing] = useState(!!(useLocation().state as any)?.choose);
  const [status, setStatus] = useState('active');
  const [tidying, setTidying] = useState(false);
  const [deleting, setDeleting] = useState<SchoolClass | null>(null);
  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [classes, teachers, untidy] = await Promise.all([classService.getAllClasses(), teacherService.list(), office ? classService.untidyNames().catch(() => []) : []]);
    const names = new Map<string, string>();
    teachers.forEach((x: any) => [x.id, x.userId].forEach((key) => key && names.set(key, fullName(x))));
    return { classes, names, untidy };
  }, [user?.schoolId, office]);
  const classes = (data?.classes || []).filter((c) => !status || c.isActive === (status === 'active'));

  const act = async (work: Promise<any>) => {
    setDeleting(null);
    try {
      await work;
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('nav.classes')}
      actions={
        <>
          <Form.Select aria-label={t('Status')} style={{ width: 160 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="active">{t('Active')}</option><option value="inactive">{t('Inactive')}</option><option value="">{t('All')}</option>
          </Form.Select>
          {office && <Button variant="outline-primary" onClick={() => setChoosing(true)}><i className="bi bi-ui-checks me-2"></i>{t('Choose classes')}</Button>}
          {office && <Button onClick={() => navigate('/classes/new')}><i className="bi bi-plus-lg me-2"></i>{t('Add a class')}</Button>}
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      {!!data?.untidy.length && (
        <Alert variant="warning" className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          {t('The names of {count} classes are not in the usual form, such as LKG-A.', { count: data.untidy.length })}
          <Button size="sm" variant="warning" onClick={() => setTidying(true)}>{t('See the new names')}</Button>
        </Alert>
      )}
      <Card className="border-0 shadow-sm">
        {classes.length === 0 ? <Empty icon="bi-door-open">{t('No classes yet')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Class')}</th><th>{t('Class teacher')}</th><th>{t('Students')}</th><th data-minor>{t('Academic year')}</th><th>{t('Fee')}</th><th></th></tr></thead>
            <tbody>
              {classes.map((c) => (
                <tr key={c.id}>
                  <td><strong>{classLabel(c)}</strong> {!c.isActive && <Badge bg="secondary">{t('Inactive')}</Badge>}{c.room && <div className="small text-muted">{t('Room')} {c.room}</div>}</td>
                  <td>{(c.teacherId && data?.names.get(c.teacherId)) || '-'}</td>
                  <td>{c.studentIds?.length || 0}{c.capacity ? ` / ${c.capacity}` : ''}</td>
                  <td>{c.academicYear}</td>
                  <td>{c.fees ? <>{money(c.fees)} <span className="small text-muted">{t(readable(c.feesType))}</span></> : '-'}</td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="outline-primary" className="me-2" onClick={() => navigate(`/classes/${c.id}`)}>{t('View')}</Button>
                    {office && <>
                      <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => navigate(`/classes/edit/${c.id}`)}><i className="bi bi-pencil"></i></Button>
                      <Button size="sm" variant="outline-secondary" className="me-2" onClick={() => act(classService.updateClassStatus(c.id, !c.isActive))}>{t(c.isActive ? 'Deactivate' : 'Activate')}</Button>
                      <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} disabled={!!c.studentIds?.length} onClick={() => setDeleting(c)}><i className="bi bi-trash"></i></Button>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
      <ClassChooser show={office && choosing} onHide={() => setChoosing(false)} onDone={() => navigate('/subjects', { state: { choose: true } })} />
      <TidyNames show={tidying} classes={data?.untidy || []} onHide={() => setTidying(false)} onDone={() => { setTidying(false); reload(); }} />
      <ConfirmDialog show={!!deleting} title={t('Delete "{name}"?', { name: classLabel(deleting) })} confirm={t('Delete')} onHide={() => setDeleting(null)} onConfirm={() => deleting && act(classService.deleteClass(deleting.id))}>
        {t('This cannot be undone.')}
      </ConfirmDialog>
    </Page>
  );
};
