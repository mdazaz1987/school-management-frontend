import React, { useState } from 'react';
import { Button, Card, Col, Form, Row } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { EnrichedStudent, teacherService } from '../services/teacherService';
import { classLabel, formatPercent } from '../utils/format';

type Sort = 'rollNo' | 'name' | 'attendance' | 'avgGrade';

export const TeacherStudents: React.FC = () => {
  const { user } = useAuth();
  const { rules } = useSchool();
  const { t } = useLang();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('rollNo');
  const classId = params.get('classId') || '';
  const classes = useLoad(() => teacherService.getMyClasses(), [user?.id]);
  const ids = (classes.data || []).map((c) => c.id).filter((id) => !classId || id === classId);
  const { data, loading, error } = useLoad(
    async () => (await Promise.all(ids.map((id) => teacherService.getEnrichedClassStudents(id)))).flat(),
    [ids.join()]
  );

  const compare = (a: EnrichedStudent, b: EnrichedStudent) => {
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'rollNo') {
      return (a.studentClass || '').localeCompare(b.studentClass || '', undefined, { numeric: true })
        || (a.rollNo || '').localeCompare(b.rollNo || '', undefined, { numeric: true });
    }
    return (a[sort] ?? 101) - (b[sort] ?? 101);
  };
  const q = search.trim().toLowerCase();
  const students = (data || []).filter((s) => !q || `${s.name} ${s.rollNo || ''} ${s.email || ''}`.toLowerCase().includes(q)).sort(compare);

  return (
    <Page title={t('nav.teacher_students')} subtitle={data ? t('{count} students', { count: students.length }) : ''} error={classes.error || error} loading={classes.loading || loading}>
      <Card className="border-0 shadow-sm mb-3">
        <Card.Body>
          <Row className="g-2">
            <Col md={4}>
              <Form.Select aria-label={t('Class')} value={classId} onChange={(e) => setParams(e.target.value ? { classId: e.target.value } : {}, { replace: true })}>
                <option value="">{t('All classes')}</option>
                {classes.data?.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
              </Form.Select>
            </Col>
            <Col md={5}><Form.Control type="search" aria-label={t('Search')} placeholder={t('Name or roll number')} value={search} onChange={(e) => setSearch(e.target.value)} /></Col>
            <Col md={3}>
              <Form.Select aria-label={t('Sort by')} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="rollNo">{t('Roll number')}</option>
                <option value="name">{t('Name')}</option>
                <option value="attendance">{t('Lowest attendance first')}</option>
                <option value="avgGrade">{t('Lowest marks first')}</option>
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      <Card className="border-0 shadow-sm">
        {students.length === 0 ? <Empty icon="bi-people">{t('No students')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Roll number')}</th><th data-title>{t('Name')}</th><th>{t('Class')}</th><th>{t('Attendance')}</th><th>{t('Average in exams')}</th><th></th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>{s.rollNo || '-'}</td>
                  <td><strong>{s.name}</strong><div className="small text-muted">{s.email}</div></td>
                  <td>{s.studentClass}</td>
                  <td className={s.attendance != null && rules && s.attendance < rules.minAttendancePercentage ? 'text-danger' : ''}>{formatPercent(s.attendance)}</td>
                  <td className={s.avgGrade != null && rules && s.avgGrade < rules.passPercentage ? 'text-danger' : ''}>{formatPercent(s.avgGrade)}</td>
                  <td className="text-end"><Button size="sm" variant="outline-primary" onClick={() => navigate(`/students/${s.id}`)}>{t('View')}</Button></td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
    </Page>
  );
};
