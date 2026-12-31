import React, { useState } from 'react';
import { Alert, Badge, Button, Col, Dropdown, Row, Tab, Tabs } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Attachments } from '../components/Attachments';
import { AttendanceView } from '../components/AttendanceView';
import { Avatar } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Credential, CredentialsModal } from '../components/CredentialsModal';
import { ExamResultsTable } from '../components/ExamResultsTable';
import { FeeOverview } from '../components/FeeOverview';
import { Facts, Section } from '../components/Fields';
import { HealthDetails } from '../components/HealthDetails';
import { Page } from '../components/Page';
import { StudentDocuments } from '../components/StudentDocuments';
import { StudentFacilities } from '../components/StudentFacilities';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import apiService, { errorText } from '../services/api';
import { customFieldService } from '../services/customFieldService';
import { examService } from '../services/examService';
import { studentLoginService } from '../services/studentLoginService';
import { studentService } from '../services/studentService';
import { missingNumbers } from '../utils/admissionPapers';
import { isOn } from '../utils/features';
import { formatDate, fullName, readable } from '../utils/format';

type ParentType = 'father' | 'mother' | 'guardian';

export const StudentDetail: React.FC = () => {
  const { id = '' } = useParams();
  const { hasRole } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [message, setMessage] = useState('');
  const [linking, setLinking] = useState<{ type: ParentType; name: string }>();
  const [closing, setClosing] = useState(false);
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const admits = office || hasRole('RECEPTIONIST');
  const staff = office || hasRole('TEACHER');

  const { data, loading, error, setError, reload } = useLoad(async () => {
    const [student, results, fields, aadhaar] = await Promise.all([
      studentService.getStudentById(id),
      staff ? examService.resultsOfStudent(id) : [],
      customFieldService.list({ entityType: 'STUDENT' }),
      admits ? studentService.getMaskedAadhaar(id) : null,
    ]);
    return { student, results, fields, aadhaar };
  }, [id, admits, staff]);
  const s = data?.student;
  const p = s?.parentInfo;
  const hasParentLogin = !!(s?.fatherUserId || s?.motherUserId || s?.guardianUserId || s?.parentId);
  const missing = s && admits ? missingNumbers(rules, s, !!data?.aadhaar) : [];

  const act = async (work: () => Promise<any>) => {
    try {
      setError('');
      await work();
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  /** Asks first when the login exists: with a wrong number the student would go to a stranger. */
  const parentLogin = (type: ParentType) => act(async () => {
    const found = await studentService.findParentLogin(p?.[`${type}Email`], p?.[`${type}Phone`]);
    if (found.exists) setLinking({ type, name: found.name || '-' });
    else await addParentLogin(type);
  });
  const addParentLogin = async (type: ParentType) => {
    const result = await studentService.addParentAccount(id, type);
    if (result.credentialsCreated.length) setCredentials(result.credentialsCreated);
    else setMessage(t('This parent already had a login. The student has been added to it.'));
  };

  const document = (type: string, name?: string) =>
    name ? <Attachments files={[name]} load={(n) => apiService.blob(`/students/${id}/documents/${type}/${encodeURIComponent(n)}`)} /> : null;
  const contact = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' • ');

  return (
    <Page
      title={s ? <span className="d-flex align-items-center gap-3"><Avatar src={s.profilePicture} size={64} />{fullName(s)}</span> : ''}
      subtitle={s && <>{contact(s.admissionNumber, s.className, s.rollNumber && `${t('Roll number')} ${s.rollNumber}`)} {!s.isActive && <Badge bg="secondary">{t('Inactive')}</Badge>}</>}
      actions={
        <>
          {admits && s && (
            <>
              <Button onClick={() => navigate(`/students/${id}/edit`)}><i className="bi bi-pencil me-2"></i>{t('Edit')}</Button>
              <Dropdown>
                <Dropdown.Toggle variant="outline-primary">{t('Login for a parent')}</Dropdown.Toggle>
                <Dropdown.Menu>
                  <Dropdown.Item disabled={!p?.fatherEmail && !p?.fatherPhone} onClick={() => parentLogin('father')}>{t('Father')}</Dropdown.Item>
                  <Dropdown.Item disabled={!p?.motherEmail && !p?.motherPhone} onClick={() => parentLogin('mother')}>{t('Mother')}</Dropdown.Item>
                  <Dropdown.Item disabled={!p?.guardianEmail && !p?.guardianPhone} onClick={() => parentLogin('guardian')}>{t('Guardian')}</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
              {office && <Button variant={s.isActive ? 'outline-danger' : 'outline-success'} onClick={() => act(() => studentService.updateStatus(id, !s.isActive))}>{t(s.isActive ? 'Deactivate' : 'Activate')}</Button>}
            </>
          )}
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      success={message}
      onCloseSuccess={() => setMessage('')}
      loading={loading && !data}
    >
      {s && data && (
        <Tabs defaultActiveKey="about" mountOnEnter className="mb-3">
          <Tab eventKey="about" title={t('Details')}>
            <Row>
              <Col lg={6}>
                <Section title="Student">
                  <Facts facts={[
                    ['Email', s.email], ['Phone', s.phone], ['Date of birth', formatDate(s.dateOfBirth, '')], ['Gender', t(readable(s.gender))],
                    ['Blood group', s.bloodGroup], ['Nationality', s.nationality], ['Religion', t(s.religion || '')],
                    ['Address', contact(s.address?.addressLine1, s.address?.city, s.address?.state, s.address?.zipCode)],
                  ]} />
                </Section>
              </Col>
              <Col lg={6}>
                <Section title="Class and admission">
                  <Facts facts={[
                    ['Class', s.className], ['Roll number', s.rollNumber], ['Admission number', s.admissionNumber], ['Admission date', formatDate(s.admissionDate, '')],
                    ['Academic year', s.academicInfo?.academicYear], ['Stream', s.academicInfo?.stream],
                    ['Previous school', contact(s.academicInfo?.previousSchool, s.academicInfo?.previousClass)],
                  ]} />
                </Section>
              </Col>
              <Col lg={6}>
                <Section title="Parents">
                  <Facts facts={[
                    ['Father', contact(p?.fatherName, p?.fatherPhone, p?.fatherEmail, p?.fatherOccupation)],
                    ['Mother', contact(p?.motherName, p?.motherPhone, p?.motherEmail, p?.motherOccupation)],
                    ['Guardian', contact(p?.guardianName, p?.guardianRelation, p?.guardianPhone, p?.guardianEmail)],
                  ]} />
                </Section>
              </Col>
              {admits && s.ownLogin !== undefined && (
                <Col lg={6}>
                  <Section
                    title="Logins"
                    actions={office && s.isActive && (s.ownLogin
                      ? hasParentLogin && <Button size="sm" variant="outline-secondary" onClick={() => setClosing(true)}>{t('Close the student login')}</Button>
                      : <Button size="sm" variant="outline-primary" onClick={() => act(async () => setCredentials([await studentLoginService.openOne(id)]))}>{t('Give the student their own login')}</Button>)}
                  >
                    <p className={hasParentLogin || s.ownLogin ? 'mb-0' : 'mb-0 text-danger'}>
                      {t(!s.ownLogin ? (hasParentLogin ? 'Parent and student use one login: that of the parent.' : 'Nobody can sign in for this student. Add a login for a parent.')
                        : !hasParentLogin ? 'Only the student has a login. No parent has one yet.'
                          : s.sharedLogin ? 'The student also has a login of their own; the parent can do everything too.'
                            : 'The student has a login of their own, next to that of the parent.')}
                    </p>
                  </Section>
                </Col>
              )}
              {admits && (
                <Col lg={6}>
                  <Section title="Government IDs">
                    {missing.length > 0 && <Alert variant="warning" className="py-2">{t('Number still missing: {names}', { names: missing.map((x) => t(x)).join(', ') })}</Alert>}
                    <Facts facts={[
                      ['Aadhaar number', data.aadhaar], ['Aadhaar document', document('aadhaar', s.aadhaarAttachmentId)],
                      ['APAAR ID', s.apaarId], ['APAAR document', document('apaar', s.apaarAttachmentId)],
                      ['Birth certificate number', s.birthCertificateNumber], ['Birth certificate', document('birth-certificate', s.birthCertificateAttachmentId)],
                      ...(s.idNumbers || []).map((n): [string, string] => [n.name, n.number]),
                    ]} />
                  </Section>
                </Col>
              )}
              <Col lg={6}><StudentFacilities key={JSON.stringify(s.facilities)} studentId={id} /></Col>
              {admits && <Col lg={6}><StudentDocuments student={s} /></Col>}
              {data.fields.length > 0 && (
                <Col lg={6}>
                  <Section title="More about the student">
                    <Facts facts={data.fields.map((f) => {
                      const v = s.customFields?.[f.fieldName];
                      return [f.fieldLabel, typeof v === 'boolean' ? t(v ? 'Yes' : 'No') : v];
                    })} />
                  </Section>
                </Col>
              )}
            </Row>
          </Tab>
          {staff && <Tab eventKey="attendance" title={t('nav.attendance')}><AttendanceView studentId={id} /></Tab>}
          {staff && <Tab eventKey="results" title={t('Results')}><Section title="Exam results"><ExamResultsTable results={data.results} /></Section></Tab>}
          {staff && isOn(rules, 'health') && <Tab eventKey="health" title={t('Health')}><HealthDetails studentId={id} /></Tab>}
          {(office || hasRole('PRINCIPAL')) && <Tab eventKey="fees" title={t('nav.fees')}><FeeOverview studentId={id} /></Tab>}
        </Tabs>
      )}
      <ConfirmDialog
        show={!!linking}
        variant="primary"
        title={t('Add the student to the login of {name}?', { name: linking?.name || '' })}
        confirm={t('Add')}
        onHide={() => setLinking(undefined)}
        onConfirm={() => { const { type } = linking!; setLinking(undefined); act(() => addParentLogin(type)); }}
      >
        {t('This mobile number or email already has a login. Whoever uses it will see this student. If that is someone else, correct the number first.')}
      </ConfirmDialog>
      <ConfirmDialog
        show={closing}
        variant="primary"
        title={t('Close the login of {name}?', { name: s ? fullName(s) : '' })}
        confirm={t('Close the login')}
        onHide={() => setClosing(false)}
        onConfirm={() => { setClosing(false); act(() => studentLoginService.closeOne(id)); }}
      >
        {t('The student then uses the login of the parent. Homework, marks and quizzes all stay.')}
      </ConfirmDialog>
      <CredentialsModal show={credentials.length > 0} credentials={credentials} onHide={() => setCredentials([])} />
    </Page>
  );
};
