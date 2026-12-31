import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form } from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { ClassSubjects } from '../components/ClassSubjects';
import { Empty, Page } from '../components/Page';
import { StandardSubjects } from '../components/StandardSubjects';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { Subject } from '../types';
import { classLabel, fullName, readable } from '../utils/format';

export const SubjectList: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const choose = !!(useLocation().state as any)?.choose;
  const [byClass, setByClass] = useState(false);
  const [adding, setAdding] = useState(false);
  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [subjects, classes, teachers, missing] = await Promise.all([subjectService.getAllSubjects(), classService.getAllClasses(), teacherService.list(), subjectService.missingStandard().catch(() => [])]);
    return {
      missing,
      active: classes.filter((c) => c.isActive),
      subjects: subjects.sort((a, b) => a.name.localeCompare(b.name)),
      classes: new Map(classes.map((c) => [c.id, classLabel(c)])),
      teachers: new Map(teachers.map((x) => [x.id, fullName(x)])),
    };
  }, [user?.schoolId]);
  // Straight after the classes were chosen, or from the first steps on the dashboard
  const ready = !!data;
  useEffect(() => {
    if (!choose || !ready) return;
    (data!.missing.length ? setAdding : setByClass)(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choose, ready]);
  const q = search.trim().toLowerCase();
  const subjects = (data?.subjects || []).filter((s) => !q || `${s.name} ${s.code} ${s.category || ''}`.toLowerCase().includes(q));
  const names = (ids: string[] | undefined, all?: Map<string, string>) => (ids || []).map((x) => all?.get(x)).filter(Boolean).join(', ') || '-';

  const toggle = async (s: Subject) => {
    try {
      await (s.isActive ? subjectService.deactivate(s.id) : subjectService.activate(s.id));
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('nav.subjects')}
      actions={
        <>
          {!!data?.subjects.length && !!data.active.length && <Button variant="outline-primary" onClick={() => setByClass(true)}><i className="bi bi-ui-checks me-2"></i>{t('Subjects of each class')}</Button>}
          <Button onClick={() => navigate('/subjects/new')}><i className="bi bi-plus-lg me-2"></i>{t('Add a subject')}</Button>
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      {!!data?.missing.length && (
        <Alert variant="info" className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          {t('{count} classes have no subjects yet. The usual subjects of your board can be added to them.', { count: new Set(data.missing.flatMap((s) => s.classes)).size })}
          <Button size="sm" onClick={() => setAdding(true)}>{t('Choose subjects')}</Button>
        </Alert>
      )}
      <Form.Control type="search" className="mb-3" aria-label={t('Search')} placeholder={t('Name or code')} value={search} onChange={(e) => setSearch(e.target.value)} />
      <Card className="border-0 shadow-sm">
        {subjects.length === 0 ? <Empty icon="bi-book">{t('No subjects yet')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Subject')}</th><th>{t('Type')}</th><th>{t('Classes')}</th><th>{t('Teachers')}</th><th></th></tr></thead>
            <tbody>
              {subjects.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong> <span className="text-muted">{s.code}</span> {!s.isActive && <Badge bg="secondary">{t('Inactive')}</Badge>}</td>
                  <td>{t(readable(s.type)) || '-'}</td>
                  <td>{names(s.classIds, data?.classes)}</td>
                  <td>{names(s.teacherIds, data?.teachers)}</td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => navigate(`/subjects/${s.id}/edit`)}><i className="bi bi-pencil"></i></Button>
                    <Button size="sm" variant={s.isActive ? 'outline-danger' : 'outline-success'} onClick={() => toggle(s)}>{t(s.isActive ? 'Deactivate' : 'Activate')}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
      <StandardSubjects show={adding} schoolId={user?.schoolId} onHide={() => setAdding(false)} onDone={async () => { setAdding(false); await reload(); setByClass(true); }} />
      <ClassSubjects show={byClass} classes={data?.active || []} subjects={data?.subjects || []} onHide={() => { setByClass(false); reload(); }} onDone={() => { setByClass(false); reload(); }} />
    </Page>
  );
};
