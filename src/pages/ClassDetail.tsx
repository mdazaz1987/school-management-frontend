import React, { useState } from 'react';
import { Badge, Button, Col, Form, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { ListTable } from '../components/ListTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Facts, Section } from '../components/Fields';
import { MoveStudents } from '../components/MoveStudents';
import { Empty, Page } from '../components/Page';
import { StudentPicker } from '../components/StudentPicker';
import { TimetableGrid } from '../components/TimetableGrid';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { studentService } from '../services/studentService';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { timetableService } from '../services/timetableService';
import { Student } from '../types';
import { classLabel, fullName, readable } from '../utils/format';

export const ClassDetail: React.FC = () => {
  const { id = '' } = useParams();
  const { t } = useLang();
  const { money } = useSchool();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [adding, setAdding] = useState<Student | null>(null);
  const [removing, setRemoving] = useState<Student | null>(null);
  const [message, setMessage] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [moving, setMoving] = useState(false);

  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [cls, students, teachers, subjects, timetable] = await Promise.all([
      classService.getClassById(id), studentService.getStudentsByClass(id), teacherService.list(), subjectService.getAllSubjects(),
      timetableService.getByClass(id).catch((e) => { if (e?.response?.status === 404) return null; throw e; }),
    ]);
    const teacher = teachers.find((x: any) => cls.teacherId && (x.id === cls.teacherId || x.userId === cls.teacherId));
    const names = subjects.filter((s) => cls.subjects?.includes(s.id) || cls.subjects?.includes(s.name) || s.classIds?.includes(id)).map((s) => s.name);
    students.sort((a, b) => (a.rollNumber || '').localeCompare(b.rollNumber || '', undefined, { numeric: true }));
    return { cls, students, teacher, subjects: names, timetable };
  }, [id]);
  const c = data?.cls;
  const picked = (data?.students || []).filter((s) => chosen.includes(s.id));

  const act = async (work: Promise<any>, done: string) => {
    setAdding(null);
    setRemoving(null);
    try {
      await work;
      setMessage(done);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={classLabel(c)}
      subtitle={c && <>{c.academicYear} {!c.isActive && <Badge bg="secondary">{t('Inactive')}</Badge>}</>}
      actions={
        <>
          {office && <Button onClick={() => navigate(`/classes/edit/${id}`)}><i className="bi bi-pencil me-2"></i>{t('Edit')}</Button>}
          <Button variant="outline-secondary" onClick={() => navigate('/classes')}>{t('Back')}</Button>
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading && !data}
    >
      {c && data && (
        <>
          <Row>
            <Col lg={6}>
              <Section title="Class">
                <Facts facts={[
                  ['Class teacher', data.teacher ? fullName(data.teacher) : t('None')], ['Subjects', data.subjects.join(', ')], ['Room', c.room],
                  ['Students', `${data.students.length}${c.capacity ? ` / ${c.capacity}` : ''}`],
                  ['Fee', c.fees ? `${money(c.fees)} (${t(readable(c.feesType))})` : ''], ['Description', c.description],
                ]} />
              </Section>
            </Col>
            {office && <Col lg={6}>
              <Section title="Add a student to this class" hint="A student who is in another class moves here.">
                <StudentPicker value={adding} onChange={setAdding} />
                <Button className="mt-3" disabled={!adding} onClick={() => adding && act(classService.addStudent(id, adding.id), t('{name} is in this class now.', { name: fullName(adding) }))}>{t('Add')}</Button>
              </Section>
            </Col>}
          </Row>
          <Section title="Students" actions={office &&
            <div className="d-flex gap-2">
              {picked.length > 0 && <Button size="sm" onClick={() => setMoving(true)}>{t('Move {count} to another class', { count: picked.length })}</Button>}
              <Button size="sm" variant="outline-primary" onClick={() => navigate('/students/new')}>{t('New student')}</Button>
            </div>
          }>
            {data.students.length === 0 ? <Empty icon="bi-people">{t('There are no students in this class')}</Empty> : (
              <ListTable>
                <thead><tr>
                  {office && <th><Form.Check aria-label={t('Select all')} checked={picked.length === data.students.length} onChange={(e) => setChosen(e.target.checked ? data.students.map((s) => s.id) : [])} /></th>}
                  <th>{t('Roll number')}</th><th data-title>{t('Name')}</th><th>{t('Admission number')}</th><th></th>
                </tr></thead>
                <tbody>
                  {data.students.map((s) => (
                    <tr key={s.id}>
                      {office && <td><Form.Check aria-label={fullName(s)} checked={chosen.includes(s.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, s.id] : chosen.filter((x) => x !== s.id))} /></td>}
                      <td>{s.rollNumber || '-'}</td><td>{fullName(s)}</td><td>{s.admissionNumber}</td>
                      <td className="text-end">
                        <Button size="sm" variant="outline-primary" className="me-2" onClick={() => navigate(`/students/${s.id}`)}>{t('View')}</Button>
                        {office && <Button size="sm" variant="outline-danger" onClick={() => setRemoving(s)}>{t('Remove')}</Button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </ListTable>
            )}
          </Section>
          <Section
            title="nav.timetable"
            actions={office && <Button size="sm" variant="outline-primary" onClick={() => navigate(data.timetable ? `/timetable/${data.timetable.id}/edit` : `/timetable/new?classId=${id}`)}>{t(data.timetable ? 'Edit' : 'Create')}</Button>}
          >
            <TimetableGrid entries={data.timetable?.entries || []} />
          </Section>
        </>
      )}
      {moving && (
        <MoveStudents
          students={picked}
          fromClassId={id}
          onHide={() => setMoving(false)}
          onDone={(text) => {
            if (text) {
              setMoving(false);
              setChosen([]);
              setMessage(text);
            }
            reload();
          }}
        />
      )}
      <ConfirmDialog show={!!removing} title={t('Remove {name} from this class?', { name: fullName(removing) })} confirm={t('Remove')} onHide={() => setRemoving(null)} onConfirm={() => removing && act(classService.removeStudent(id, removing.id), t('{name} is no longer in this class.', { name: fullName(removing) }))}>
        {t('The student stays at the school, without a class.')}
      </ConfirmDialog>
    </Page>
  );
};
