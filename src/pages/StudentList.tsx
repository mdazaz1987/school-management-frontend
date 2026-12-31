import React, { useEffect, useState } from 'react';
import { Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { Avatar } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Empty, Page } from '../components/Page';
import { Pager } from '../components/Pager';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { studentService } from '../services/studentService';
import { Student } from '../types';
import { classLabel, fullName } from '../utils/format';

const PAGE_SIZE = 25;

export const StudentList: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const admits = office || hasRole('RECEPTIONIST');
  // The search box of the reception's home page leads here
  const asked = useSearchParams()[0].get('q') || '';
  const [text, setText] = useState(asked);
  const [query, setQuery] = useState(asked);
  const [classId, setClassId] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive' | ''>('active');
  const [page, setPage] = useState(0);
  const [leaving, setLeaving] = useState<Student | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => { setQuery(text.trim()); setPage(0); }, 300);
    return () => window.clearTimeout(id);
  }, [text]);

  const classes = useLoad(() => classService.getAllClasses(), [user?.schoolId]);
  const { data, loading, error, setError, reload } = useLoad(
    () => studentService.list({ page, size: PAGE_SIZE, query: query || undefined, classId: classId || undefined, active: status ? status === 'active' : undefined }),
    [user?.schoolId, page, query, classId, status]
  );

  const setActive = async (student: Student, active: boolean) => {
    setLeaving(null);
    try {
      await studentService.updateStatus(student.id, active);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('nav.students')}
      subtitle={data ? t('{count} students', { count: data.totalElements }) : ''}
      actions={<>
        {office && <Button variant="outline-primary" onClick={() => navigate('/students/import')}><i className="bi bi-file-earmark-excel me-2"></i>{t('Add from Excel')}</Button>}
        {admits && <Button onClick={() => navigate('/students/new')}><i className="bi bi-person-plus me-2"></i>{t('Add a student')}</Button>}
      </>}
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Row className="g-2 mb-3">
        <Col md={6}><Form.Control type="search" aria-label={t('Search')} placeholder={t('Name or admission number')} value={text} onChange={(e) => setText(e.target.value)} /></Col>
        <Col md={3}>
          <Form.Select aria-label={t('Class')} value={classId} onChange={(e) => { setClassId(e.target.value); setPage(0); }}>
            <option value="">{t('All classes')}</option>
            {classes.data?.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Form.Select aria-label={t('Status')} value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(0); }}>
            <option value="active">{t('At the school')}</option>
            <option value="inactive">{t('Left the school')}</option>
            <option value="">{t('All')}</option>
          </Form.Select>
        </Col>
      </Row>
      <Card className="border-0 shadow-sm">
        {!data?.content.length ? <Empty icon="bi-people">{t('No students')}</Empty> : (
          <>
            <ListTable>
              <thead><tr><th>{t('Admission number')}</th><th data-title>{t('Name')}</th><th>{t('Class')}</th><th>{t('Contact')}</th><th>{t('Status')}</th><th></th></tr></thead>
              <tbody>
                {data.content.map((s) => (
                  <tr key={s.id}>
                    <td>{s.admissionNumber}</td>
                    <td>
                      <div className="d-flex align-items-center">
                        <Avatar src={s.profilePicture} size={32} className="me-2" />
                        <div><strong>{fullName(s)}</strong>{s.rollNumber && <div className="small text-muted">{t('Roll number')}: {s.rollNumber}</div>}</div>
                      </div>
                    </td>
                    <td>{s.className || '-'}</td>
                    <td><div>{s.phone || '-'}</div><div className="small text-muted d-none d-md-block">{s.email}</div></td>
                    <td><Badge bg={s.isActive ? 'success' : 'secondary'}>{t(s.isActive ? 'Active' : 'Inactive')}</Badge></td>
                    <td className="text-end text-nowrap">
                      <Button size="sm" variant="outline-primary" className="me-2" onClick={() => navigate(`/students/${s.id}`)}>{t('View')}</Button>
                      {admits && <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => navigate(`/students/${s.id}/edit`)}><i className="bi bi-pencil"></i></Button>}
                      {office && (s.isActive
                        ? <Button size="sm" variant="outline-danger" title={t('Deactivate')} aria-label={t('Deactivate')} onClick={() => setLeaving(s)}><i className="bi bi-person-dash"></i></Button>
                        : <Button size="sm" variant="outline-success" title={t('Activate')} aria-label={t('Activate')} onClick={() => setActive(s, true)}><i className="bi bi-person-check"></i></Button>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </ListTable>
            <Pager page={page} pages={data.totalPages} onChange={setPage} />
          </>
        )}
      </Card>
      <ConfirmDialog show={!!leaving} title={t('Deactivate {name}?', { name: fullName(leaving) })} confirm={t('Deactivate')} onHide={() => setLeaving(null)} onConfirm={() => leaving && setActive(leaving, false)}>
        {t('The student can no longer sign in and disappears from class lists. Marks, fees and attendance are kept, and you can activate the student again.')}
      </ConfirmDialog>
    </Page>
  );
};
