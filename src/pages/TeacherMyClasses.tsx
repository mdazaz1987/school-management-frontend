import React from 'react';
import { Button, Card, Col, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { teacherService } from '../services/teacherService';
import { classLabel } from '../utils/format';

export const TeacherMyClasses: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(async () => {
    const [classes, periods, me] = await Promise.all([teacherService.getMyClasses(), teacherService.getTimetable(), teacherService.getMyProfile()]);
    return classes.map((c) => {
      const mine = periods.filter((p) => p.classId === c.id);
      return {
        ...c,
        lessons: mine.length,
        subjectNames: Array.from(new Set(mine.map((p) => p.subjectName).filter(Boolean))).join(', '),
        isClassTeacher: c.teacherId === me.id || c.teacherId === me.userId,
      };
    });
  }, [user?.id]);

  return (
    <Page title={t('nav.my_classes')} error={error} loading={loading}>
      {data?.length === 0 && <Empty icon="bi-door-open">{t('No class is assigned to you yet. Ask the school office.')}</Empty>}
      <Row className="g-3">
        {data?.map((c) => (
          <Col md={6} xl={4} key={c.id}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="d-flex flex-column">
                <h5 className="mb-1">{classLabel(c)}</h5>
                {c.isClassTeacher && <div className="small text-primary mb-1"><i className="bi bi-person-check me-1"></i>{t('You are the class teacher')}</div>}
                <div className="text-muted small mb-3">
                  <div>{t('Students')}: {c.studentIds?.length || 0}</div>
                  <div>{t('Your lessons per week')}: {c.lessons}</div>
                  {c.subjectNames && <div>{t('Subjects')}: {c.subjectNames}</div>}
                  {c.room && <div>{t('Room')} {c.room}</div>}
                  {c.academicYear && <div>{c.academicYear}</div>}
                </div>
                <div className="mt-auto d-flex gap-2">
                  <Button size="sm" variant="outline-primary" onClick={() => navigate(`/teacher/students?classId=${c.id}`)}>{t('Students')}</Button>
                  <Button size="sm" onClick={() => navigate(`/teacher/attendance?classId=${c.id}`)}>{t('nav.attendance')}</Button>
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </Page>
  );
};
