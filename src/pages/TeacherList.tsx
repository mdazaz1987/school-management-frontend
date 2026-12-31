import React, { useState } from 'react';
import { Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { Avatar } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { Teacher } from '../types';
import { fullName } from '../utils/format';

export const TeacherList: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const seesSubjects = office || hasRole('PRINCIPAL');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [leaving, setLeaving] = useState<Teacher | null>(null);
  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [teachers, subjects] = await Promise.all([teacherService.list(), seesSubjects ? subjectService.getAllSubjects() : []]);
    return { teachers, subjects: new Map(subjects.map((s) => [s.id, s.name])) };
  }, [user?.schoolId]);

  const q = search.trim().toLowerCase();
  const teachers = (data?.teachers || [])
    .filter((x) => !status || x.isActive === (status === 'active'))
    .filter((x) => !q || `${fullName(x)} ${x.employeeId} ${x.email} ${x.phone || ''}`.toLowerCase().includes(q))
    .sort((a, b) => fullName(a).localeCompare(fullName(b)));

  const setActive = async (teacher: Teacher, active: boolean) => {
    setLeaving(null);
    try {
      await (active ? teacherService.activateTeacher(teacher.id) : teacherService.deleteTeacher(teacher.id));
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('nav.teachers')}
      actions={office && <>
        <Button variant="outline-primary" onClick={() => navigate('/teachers/import')}><i className="bi bi-file-earmark-excel me-2"></i>{t('Add from Excel')}</Button>
        <Button onClick={() => navigate('/teachers/new')}><i className="bi bi-person-plus me-2"></i>{t('Add a teacher')}</Button>
      </>}
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Row className="g-2 mb-3">
        <Col md={9}><Form.Control type="search" aria-label={t('Search')} placeholder={t('Name, employee ID, email or phone')} value={search} onChange={(e) => setSearch(e.target.value)} /></Col>
        <Col md={3}>
          <Form.Select aria-label={t('Status')} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="active">{t('At the school')}</option>
            <option value="inactive">{t('Left the school')}</option>
            <option value="">{t('All')}</option>
          </Form.Select>
        </Col>
      </Row>
      <Card className="border-0 shadow-sm">
        {teachers.length === 0 ? <Empty icon="bi-person-badge">{t('No teachers')}</Empty> : (
          <ListTable>
            <thead><tr><th data-minor>{t('Employee ID')}</th><th data-title>{t('Name')}</th>{seesSubjects && <th>{t('Subjects')}</th>}<th>{t('Contact')}</th><th>{t('Status')}</th><th></th></tr></thead>
            <tbody>
              {teachers.map((x) => (
                <tr key={x.id}>
                  <td>{x.employeeId}</td>
                  <td>
                    <div className="d-flex align-items-center">
                      <Avatar src={x.profilePicture} size={32} className="me-2" />
                      <div><strong>{fullName(x)}</strong> {x.isPrincipal && <Badge bg="info">{t('Principal')}</Badge>}<div className="small text-muted">{t(x.employmentInfo?.designation || '')}</div></div>
                    </div>
                  </td>
                  {seesSubjects && <td>{(x.subjectIds || []).map((id) => data?.subjects.get(id)).filter(Boolean).join(', ') || '-'}</td>}
                  <td><div>{x.phone || '-'}</div><div className="small text-muted">{x.email}</div></td>
                  <td><Badge bg={x.isActive ? 'success' : 'secondary'}>{t(x.isActive ? 'Active' : 'Inactive')}</Badge></td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="outline-primary" className="me-2" onClick={() => navigate(`/teachers/${x.id}`)}>{t('View')}</Button>
                    {office && <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => navigate(`/teachers/${x.id}/edit`)}><i className="bi bi-pencil"></i></Button>}
                    {office && (x.isActive
                      ? <Button size="sm" variant="outline-danger" title={t('Deactivate')} aria-label={t('Deactivate')} onClick={() => setLeaving(x)}><i className="bi bi-person-dash"></i></Button>
                      : <Button size="sm" variant="outline-success" title={t('Activate')} aria-label={t('Activate')} onClick={() => setActive(x, true)}><i className="bi bi-person-check"></i></Button>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
      <ConfirmDialog show={!!leaving} title={t('Deactivate {name}?', { name: fullName(leaving) })} confirm={t('Deactivate')} onHide={() => setLeaving(null)} onConfirm={() => leaving && setActive(leaving, false)}>
        {t('The teacher can no longer sign in, and their lessons in the timetables become free. You can activate the teacher again, but have to assign the lessons anew.')}
      </ConfirmDialog>
    </Page>
  );
};
