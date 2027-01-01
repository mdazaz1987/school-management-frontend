import React from 'react';
import { Button, Card, Col, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { parentService } from '../services/parentService';
import { pageIsOn } from '../utils/features';
import { formatDate, fullName, readable } from '../utils/format';

export const ParentChildren: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(() => parentService.getMyChildren(), [user?.id]);

  return (
    <Page title={t(hasRole('FAMILY') ? 'My details' : 'nav.my_children')} error={error} loading={loading}>
      {data?.length === 0 && <Empty icon="bi-people">{t('No child is linked to your account. Ask the school office to link it.')}</Empty>}
      <Row className="g-3">
        {data?.map((c) => (
          <Col lg={6} key={c.id}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body>
                <h5 className="mb-0">{fullName(c)}</h5>
                <p className="text-muted">{c.className}</p>
                <dl className="row mb-3">
                  {([
                    ['Admission number', c.admissionNumber],
                    ['Roll number', c.rollNumber],
                    ['Date of birth', c.dateOfBirth && formatDate(c.dateOfBirth)],
                    ['Gender', c.gender && t(readable(c.gender))],
                    ['Blood group', c.bloodGroup],
                    ['Email', c.email],
                    ['Phone', c.phone],
                  ] as [string, string | undefined][]).filter(([, value]) => value).map(([label, value]) => (
                    <React.Fragment key={label}>
                      <dt className="col-5 fw-normal text-muted">{t(label)}</dt>
                      <dd className="col-7 mb-1 text-break">{value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                <div className="d-flex flex-wrap gap-2">
                  {[['assignments', 'nav.assignments'], ['quizzes', 'nav.quizzes_tests'], ['study-materials', 'nav.study_materials'], ['attendance', 'nav.attendance'], ['performance', 'nav.performance'], ['timetable', 'nav.timetable'], ['fees', 'nav.fees'], ['leave', 'Leave'], ['diary', 'Class diary'], ['documents', 'Documents'], ['meetings', 'Parent-teacher meetings'], ['requests', 'Requests'], ['health', 'Health']].filter(([page]) => pageIsOn(rules, `/parent/${page}`)).map(([page, label]) => (
                    <Button key={page} size="sm" variant="outline-primary" onClick={() => navigate(`/parent/${page}?child=${c.id}`)}>{t(label)}</Button>
                  ))}
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </Page>
  );
};
