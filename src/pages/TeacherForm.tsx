import React, { useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Credential, CredentialsModal } from '../components/CredentialsModal';
import { CustomFieldInputs } from '../components/CustomFieldInputs';
import { CheckList, Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { PayAccountFields } from '../components/PayAccount';
import { ProvidentFundFields } from '../components/ProvidentFund';
import { SelectOrWrite } from '../components/SelectOrWrite';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { customFieldService } from '../services/customFieldService';
import { payrollService, QrChange } from '../services/payrollService';
import { schoolService } from '../services/schoolService';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { Address, EmploymentInfo, QualificationInfo, Teacher } from '../types';
import { isOn } from '../utils/features';
import { COUNTRIES, DEGREES, DEPARTMENTS, EMPLOYMENT_TYPES, INDIAN_STATES, isIndia, MARITAL_STATUSES } from '../utils/choices';
import { classLabel } from '../utils/format';
import { BLOOD_GROUPS, GENDERS } from './StudentForm';

const OTHER = 'OTHER';

const list = (text: string) => text.split(',').map((x) => x.trim()).filter(Boolean);

export const TeacherForm: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useLang();
  const { school, today, rules, reload } = useSchool();
  // A teacher most likely lives where the school is
  const country = school?.address?.country?.trim() || (rules?.currency === 'INR' ? 'India' : '');
  const designations = rules?.designations || [];
  const navigate = useNavigate();
  const [form, setForm] = useState<Partial<Teacher> & { password?: string }>({ joiningDate: today });
  const [address, setAddress] = useState<Address>({});
  const [study, setStudy] = useState<QualificationInfo>({});
  const [job, setJob] = useState<EmploymentInfo>({});
  const [qr, setQr] = useState<QrChange>();
  const [otherDesignation, setOtherDesignation] = useState(false);
  const [custom, setCustom] = useState<Record<string, any>>({});
  const [certificates, setCertificates] = useState('');
  const [specialities, setSpecialities] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [credentials, setCredentials] = useState<Credential[]>([]);

  const f = useFields(form, (part) => setForm((x) => ({ ...x, ...part })));
  const a = useFields(address, (part) => setAddress((x) => ({ ...x, ...part })));
  const q = useFields(study, (part) => setStudy((x) => ({ ...x, ...part })));
  const j = useFields(job, (part) => setJob((x) => ({ ...x, ...part })));

  const { data, loading, error } = useLoad(async () => {
    const [subjects, classes, fields, teacher] = await Promise.all([
      subjectService.getAllSubjects(), classService.getAllClasses(),
      customFieldService.list({ entityType: 'TEACHER', activeOnly: true }),
      id ? teacherService.getTeacherById(id) : null,
    ]);
    return { subjects, classes, fields, teacher };
  }, [id, user?.schoolId]);

  useEffect(() => {
    const teacher = data?.teacher;
    if (!teacher) return;
    setForm(teacher);
    setAddress(teacher.address || {});
    setStudy(teacher.qualificationInfo || {});
    setJob(teacher.employmentInfo || {});
    setCustom(teacher.customFields || {});
    setCertificates((teacher.qualificationInfo?.certifications || []).join(', '));
    setSpecialities((teacher.qualificationInfo?.specializations || []).join(', '));
  }, [data]);

  // The school may be loaded after the form is shown
  useEffect(() => {
    if (id || !country) return;
    setAddress((x) => ({ country, ...x }));
    if (isIndia(country)) setForm((x) => ({ nationality: 'Indian', ...x }));
  }, [id, country]);

  /** A designation written by hand goes on the list of the school, so that it can be chosen for the next teacher. */
  const saveDesignation = async () => {
    const name = job.designation?.trim().replace(/\s+/g, ' ') || '';
    if (!otherDesignation || !name) return name;
    const listed = designations.find((x) => x.toLowerCase() === name.toLowerCase());
    if (!listed && user?.schoolId) {
      await schoolService.updateConfiguration(user.schoolId, { configuration: { designations: [...designations, name] } });
      await reload();
    }
    setJob((x) => ({ ...x, designation: listed || name }));
    setOtherDesignation(false);
    return listed || name;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const designation = await saveDesignation();
      const { firstName, lastName, email, password, employeeId, phone, dateOfBirth, gender, bloodGroup, nationality, maritalStatus, subjectIds, classIds, joiningDate, isPrincipal } = form;
      const payload = {
        firstName, lastName, email, password, employeeId, phone, dateOfBirth, gender, bloodGroup, nationality, maritalStatus, joiningDate, isPrincipal,
        subjectIds: subjectIds || [],
        classIds: classIds || [],
        schoolId: user?.schoolId,
        address,
        qualificationInfo: { ...study, certifications: list(certificates), specializations: list(specialities) },
        employmentInfo: { ...job, designation },
        customFields: custom,
      };
      if (id) {
        await teacherService.updateTeacher(id, payload);
        await payrollService.setQr(id, qr);
        navigate(-1);
      } else {
        const { teacher, credentialsCreated } = await teacherService.createTeacher(payload);
        // The teacher exists by now: a second try would be refused, so the QR code is added from the edit page then
        await payrollService.setQr(teacher.id, qr).catch((err) => window.alert(`${t('The teacher was saved, but the QR code was not. Add it on the page of the teacher.')} ${t(errorText(err))}`));
        if (credentialsCreated.length) setCredentials(credentialsCreated);
        else navigate('/teachers');
      }
    } catch (err) {
      setSaveError(errorText(err));
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page
      title={t(id ? 'Edit teacher' : 'New teacher')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      {data && (
        <Form onSubmit={save}>
          <Section title="Teacher">
            <Row>
              {f.input('firstName', 'First name', { md: 4, required: true })}
              {f.input('lastName', 'Last name', { md: 4 })}
              {f.input('email', 'Email', { md: 4, type: 'email', required: true, hint: 'The teacher signs in with it.' })}
              {f.input('phone', 'Phone', { md: 4, type: 'tel' })}
              {f.input('dateOfBirth', 'Date of birth', { md: 4, type: 'date', max: today })}
              {f.select('gender', 'Gender', GENDERS, { md: 4, empty: 'Choose' })}
              {f.select('bloodGroup', 'Blood group', BLOOD_GROUPS, { md: 4, empty: 'Not known' })}
              {f.input('nationality', 'Nationality', { md: 4 })}
              {f.select('maritalStatus', 'Marital status', MARITAL_STATUSES, { md: 4, empty: 'Choose' })}
              {!id && f.input('password', 'Password', { md: 4, minLength: 8, hint: 'Leave empty to have one made up and shown to you.' })}
            </Row>
          </Section>
          <Section title="Work at the school">
            <Row>
              {f.input('employeeId', 'Employee ID', { md: 4, hint: id ? undefined : 'Leave empty to get the next number in the format of the school.' })}
              {f.input('joiningDate', 'Joining date', { md: 4, type: 'date' })}
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label htmlFor="designation">{t('Designation')}</Form.Label>
                  <Form.Select
                    id="designation"
                    value={otherDesignation ? OTHER : job.designation || ''}
                    onChange={(e) => {
                      const other = e.target.value === OTHER;
                      setOtherDesignation(other);
                      setJob((x) => ({ ...x, designation: other ? '' : e.target.value }));
                    }}
                  >
                    <option value="">{t('Choose')}</option>
                    {/* An older value that is not on the list must not disappear when the form is saved */}
                    {!otherDesignation && job.designation && !designations.includes(job.designation) && <option value={job.designation}>{job.designation}</option>}
                    {designations.map((x) => <option key={x} value={x}>{t(x)}</option>)}
                    <option value={OTHER}>{t('Other')}</option>
                  </Form.Select>
                  {otherDesignation && (
                    <Form.Control id="designationName" className="mt-2" autoFocus required maxLength={60} aria-label={t('Write the designation')} placeholder={t('Write the designation')} value={job.designation || ''} onChange={(e) => setJob((x) => ({ ...x, designation: e.target.value }))} />
                  )}
                  {otherDesignation && <Form.Text className="text-muted">{t('It is added to the list of the school.')}</Form.Text>}
                </Form.Group>
              </Col>
              <SelectOrWrite id="department" label="Department" options={DEPARTMENTS} value={job.department} onChange={(department) => setJob((x) => ({ ...x, department }))} />
              {j.select('employmentType', 'Employment type', EMPLOYMENT_TYPES, { md: 4, empty: 'Choose' })}
              {j.input('salary', 'Monthly salary', { md: 4, type: 'number', min: 0, step: 0.01 })}
            </Row>
            <Row>
              <Col md={6}><CheckList id="subject" label="Subjects" options={data.subjects.filter((s) => s.isActive).map((s) => ({ value: s.id, label: s.name }))} selected={form.subjectIds} onChange={(subjectIds) => setForm((x) => ({ ...x, subjectIds }))} /></Col>
              <Col md={6}><CheckList id="class" label="Classes" options={data.classes.filter((c) => c.isActive).map((c) => ({ value: c.id, label: classLabel(c) }))} selected={form.classIds} onChange={(classIds) => setForm((x) => ({ ...x, classIds }))} /></Col>
              {f.check('isPrincipal', 'This person is the principal', 'The principal decides about the leave of teachers and can see the whole school, but not change it.')}
            </Row>
          </Section>
          <Section title="Qualification and experience">
            <Row>
              <SelectOrWrite id="highestDegree" label="Highest degree" options={DEGREES} value={study.highestDegree} onChange={(highestDegree) => setStudy((x) => ({ ...x, highestDegree }))} />
              {q.input('university', 'University', { md: 4 })}
              {q.input('yearOfPassing', 'Year of passing', { md: 4, type: 'number', min: 1950, max: 2100 })}
              {q.input('percentage', 'Result (%)', { md: 4, type: 'number', min: 0, max: 100, step: 0.01 })}
              {j.input('totalExperience', 'Years of experience', { md: 4, type: 'number', min: 0 })}
              {j.input('previousSchool', 'Previous school', { md: 4 })}
              <Col md={6}><Form.Group className="mb-3" controlId="certificates"><Form.Label>{t('Certificates (separated by commas)')}</Form.Label><Form.Control value={certificates} onChange={(e) => setCertificates(e.target.value)} /></Form.Group></Col>
              <Col md={6}><Form.Group className="mb-3" controlId="specialities"><Form.Label>{t('Specialities (separated by commas)')}</Form.Label><Form.Control value={specialities} onChange={(e) => setSpecialities(e.target.value)} /></Form.Group></Col>
            </Row>
          </Section>
          <Section title="Address">
            <Row>
              {a.input('street', 'Street', { md: 12 })}
              <SelectOrWrite id="country" label="Country" md={6} options={COUNTRIES} value={address.country} onChange={(x) => setAddress((all) => ({ ...all, country: x }))} />
              {isIndia(address.country) ? a.select('state', 'State', INDIAN_STATES, { empty: 'Choose' }) : a.input('state', 'State')}
              {a.input('city', 'City')}
              {a.input('zipCode', 'Postal code')}
            </Row>
          </Section>
          {isOn(rules, 'payroll') && rules?.providentFund?.enabled && (
            <Section title="Provident fund (PF)"><ProvidentFundFields job={job} onChange={(part) => setJob((x) => ({ ...x, ...part }))} /></Section>
          )}
          <Section title="Bank details">
            <Row>
              {j.input('panNumber', 'Tax number of the person')}
            </Row>
            <PayAccountFields account={job} onChange={(part) => setJob((x) => ({ ...x, ...part }))} hasQr={!!job.upiQr} qrUrl={id && payrollService.qrUrl(id)} qr={qr} onQr={isOn(rules, 'payroll') ? setQr : undefined} />
          </Section>
          {data.fields.length > 0 && <Section title="More about the teacher"><CustomFieldInputs fields={data.fields} values={custom} onChange={setCustom} /></Section>}
          <div className="d-flex gap-2 mb-4">
            <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save')}</Button>
            <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Cancel')}</Button>
          </div>
        </Form>
      )}
      <CredentialsModal show={credentials.length > 0} credentials={credentials} onHide={() => navigate('/teachers')} />
    </Page>
  );
};
