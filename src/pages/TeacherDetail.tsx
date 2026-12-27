import React from 'react';
import { Badge, Button, Col, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Facts, Section } from '../components/Fields';
import { Page } from '../components/Page';
import { SecureImage } from '../components/SecureImage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { classService } from '../services/classService';
import { customFieldService } from '../services/customFieldService';
import { payrollService } from '../services/payrollService';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { isOn } from '../utils/features';
import { classLabel, formatDate, formatPercent, fullName, readable } from '../utils/format';

export const TeacherDetail: React.FC = () => {
  const { id = '' } = useParams();
  const { t } = useLang();
  const { money, rules } = useSchool();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  // HR sees what a teacher earns, but not the classes and subjects of the school
  const hrOnly = !office && !hasRole('PRINCIPAL');
  const { data, loading, error } = useLoad(async () => {
    if (hrOnly) return { teacher: await teacherService.getTeacherById(id), fields: [], subjects: '', classes: '', classTeacherOf: '' };
    const [teacher, subjects, classes, fields] = await Promise.all([
      teacherService.getTeacherById(id), subjectService.getAllSubjects(), classService.getAllClasses(), customFieldService.list({ entityType: 'TEACHER' }),
    ]);
    return {
      teacher, fields,
      subjects: subjects.filter((s) => teacher.subjectIds?.includes(s.id)).map((s) => s.name).join(', '),
      classes: classes.filter((c) => teacher.classIds?.includes(c.id)).map(classLabel).join(', '),
      classTeacherOf: classes.filter((c) => c.teacherId === teacher.id || (!!c.teacherId && c.teacherId === (teacher as any).userId)).map(classLabel).join(', '),
    };
  }, [id]);
  const x = data?.teacher;
  const q = x?.qualificationInfo;
  const j = x?.employmentInfo;
  const a = x?.address;

  return (
    <Page
      title={x ? <span className="d-flex align-items-center gap-3"><Avatar src={x.profilePicture} size={64} />{fullName(x)}</span> : ''}
      subtitle={x && <>{[x.employeeId, t(j?.designation || '')].filter(Boolean).join(' • ')} {x.isPrincipal && <Badge bg="info">{t('Principal')}</Badge>} {!x.isActive && <Badge bg="secondary">{t('Inactive')}</Badge>}</>}
      actions={
        <>
          {office && <Button onClick={() => navigate(`/teachers/${id}/edit`)}><i className="bi bi-pencil me-2"></i>{t('Edit')}</Button>}
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>
        </>
      }
      error={error}
      loading={loading}
    >
      {x && data && (
        <Row>
          <Col lg={6}>
            <Section title="Teacher">
              <Facts facts={[
                ['Email', x.email], ['Phone', x.phone], ['Date of birth', formatDate(x.dateOfBirth, '')], ['Gender', t(readable(x.gender))], ['Blood group', x.bloodGroup],
                ['Nationality', x.nationality], ['Marital status', t(x.maritalStatus || '')], ['Address', [a?.street, a?.city, a?.state, a?.zipCode, a?.country && t(a.country)].filter(Boolean).join(', ')],
              ]} />
            </Section>
          </Col>
          <Col lg={6}>
            <Section title="Work at the school">
              <Facts facts={[
                ['Subjects', data.subjects], ['Classes', data.classes], ['Class teacher of', data.classTeacherOf], ['Department', t(j?.department || '')], ['Employment type', t(j?.employmentType || '')],
                ['Joining date', formatDate(x.joiningDate, '')], ['Monthly salary', j?.salary ? money(j.salary) : ''],
              ]} />
            </Section>
          </Col>
          <Col lg={6}>
            <Section title="Qualification and experience">
              <Facts facts={[
                ['Highest degree', q?.highestDegree], ['University', q?.university], ['Year of passing', q?.yearOfPassing], ['Result (%)', formatPercent(q?.percentage, '')],
                ['Certificates', q?.certifications?.join(', ')], ['Specialities', q?.specializations?.join(', ')],
                ['Years of experience', j?.totalExperience], ['Previous school', j?.previousSchool],
              ]} />
            </Section>
          </Col>
          {(office || hrOnly) && <Col lg={6}>
            <Section title="Bank details">
              <Facts facts={[['Bank', j?.bankName], ['Account number', j?.bankAccountNumber], ['Bank code (IFSC, SWIFT)', j?.ifscCode], ['Tax number of the person', j?.panNumber],
                ['Name of the account holder', j?.accountHolder], ['UPI ID', j?.upiId], ['Wants to be paid by', j?.payMethod && t(readable(j.payMethod))],
                ...(rules?.providentFund?.enabled && isOn(rules, 'payroll') ? [['Provident fund (PF)', t(j?.pfMember ? 'Yes' : 'No')], ['PF number (UAN)', j?.pfMember ? j.uan : '']] as [string, string | undefined][] : [])]} />
              {j?.upiQr && isOn(rules, 'payroll') && <SecureImage src={payrollService.qrUrl(id)} alt={t('UPI QR code')} className="mt-2" style={{ maxWidth: '100%', maxHeight: 220 }} />}
            </Section>
          </Col>}
          {data.fields.length > 0 && (
            <Col lg={6}>
              <Section title="More about the teacher">
                <Facts facts={data.fields.map((f) => { const v = x.customFields?.[f.fieldName]; return [f.fieldLabel, typeof v === 'boolean' ? t(v ? 'Yes' : 'No') : v]; })} />
              </Section>
            </Col>
          )}
        </Row>
      )}
    </Page>
  );
};
