import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, InputGroup, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Credential, CredentialsModal } from '../components/CredentialsModal';
import { CustomFieldInputs } from '../components/CustomFieldInputs';
import { DocumentPicker } from '../components/DocumentPicker';
import { FacilityChooser, isComplete } from '../components/FacilityChooser';
import { Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { customFieldService } from '../services/customFieldService';
import { FacilityChoice, facilityService } from '../services/facilityService';
import { feeService } from '../services/feeService';
import { NewDocument, studentDocumentService } from '../services/studentDocumentService';
import { studentService } from '../services/studentService';
import { Facilities, FeeItem, Student, StudentCreateRequest } from '../types';
import { askedNumbers, isNeeded, missingCopies, NUMBER_FIELDS } from '../utils/admissionPapers';
import { classLabel, isoDay } from '../utils/format';
import { hasStreams, previousClass } from '../utils/schoolLevels';
import { studentsSignIn } from '../utils/studentLogins';

export const GENDERS = [{ value: 'FEMALE', label: 'Female' }, { value: 'MALE', label: 'Male' }, { value: 'OTHER', label: 'Other' }];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
/** Saved as written here; the screens translate them. */
export const RELIGIONS = ['Hindu', 'Muslim', 'Christian', 'Sikh', 'Buddhist', 'Jain', 'Parsi (Zoroastrian)', 'Jewish', 'Other'];
type ParentType = 'father' | 'mother' | 'guardian';
type FormData = Partial<StudentCreateRequest>;

/** The server sends empty fields too; here a field that is there means it is used. */
const onlyUsed = (f?: Facilities): Facilities => Object.fromEntries(Object.entries(f || {}).filter(([, v]) => v !== null && v !== undefined));

const fromStudent = (s: Student): FormData => ({
  ...s,
  ...s.address,
  ...s.parentInfo,
  ...s.academicInfo,
  // Never sent back in full: empty means unchanged
  aadhaarNumber: '',
}) as FormData;

export const StudentForm: React.FC = () => {
  const { id } = useParams();
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { today, rules, money } = useSchool();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN'); // a receptionist admits students but has no fees

  const [form, setForm] = useState<FormData>({ admissionDate: today, nationality: 'Indian' });
  const [ownRollNumber, setOwnRollNumber] = useState(false);
  const [custom, setCustom] = useState<Record<string, any>>({});
  const [numbersOf, setNumbersOf] = useState<string[]>([]); // other IDs this student had when the page opened
  const [photo, setPhoto] = useState<File>();
  const [documents, setDocuments] = useState<NewDocument[]>([]);
  const [password, setPassword] = useState('');
  const [parentLogin, setParentLogin] = useState<ParentType | ''>('father');
  const [parentPassword, setParentPassword] = useState('');
  const [parentKnown, setParentKnown] = useState<string>(); // the name on the login the parent has already
  const [withFee, setWithFee] = useState(false);
  const [feeItems, setFeeItems] = useState<FeeItem[]>([]);
  const [discount, setDiscount] = useState('');
  const [feeDue, setFeeDue] = useState(isoDay(new Date(Date.now() + 7 * 86400000)));
  const [parts, setParts] = useState<number>();
  const [facility, setFacility] = useState<FacilityChoice>({});
  const [savedFacility, setSavedFacility] = useState<Facilities>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedId, setSavedId] = useState('');
  const [credentials, setCredentials] = useState<Credential[]>([]);

  const before = (classId?: string) => previousClass(data?.classes.find((c) => c.id === classId), rules?.classNames);
  const change = (part: FormData) => setForm((f) => {
    const next = { ...f, ...part };
    // A new student comes from the class before, unless something else was typed
    if (!id && part.classId !== undefined && (!f.previousClass || f.previousClass === before(f.classId))) next.previousClass = before(part.classId);
    return next;
  });
  const { input, select } = useFields<FormData>(form, change);

  const withHostel = !!rules?.hostelEnabled;
  const { data, loading, error } = useLoad(async () => {
    const [classes, fields, options, student, hostels] = await Promise.all([
      classService.getAllClasses(),
      customFieldService.list({ entityType: 'STUDENT', activeOnly: true }),
      office ? feeService.options() : null,
      id ? studentService.getStudentById(id) : null,
      withHostel ? facilityService.hostels() : [],
    ]);
    return { classes: classes.filter((c) => c.isActive || c.id === student?.classId), fields, options, student, hostels };
  }, [id, user?.schoolId, office, withHostel]);

  useEffect(() => {
    if (!id && rules) setForm((f) => (f.academicYear ? f : { ...f, academicYear: rules.academicYear }));
  }, [id, rules]);
  useEffect(() => {
    if (!data) return;
    if (data.student) {
      setForm(fromStudent(data.student));
      setCustom(data.student.customFields || {});
      setNumbersOf((data.student.idNumbers || []).map((n) => n.name));
      setFacility(onlyUsed(data.student.facilities));
      setSavedFacility(onlyUsed(data.student.facilities));
    } else {
      const items = data.options?.admissionFeeItems || [];
      setFeeItems(items);
      setWithFee(items.length > 0);
    }
  }, [data]);

  // The server gives the roll number when a student gets a class, unless one is typed here
  const newClass = (form.classId || '') !== (data?.student?.classId || '');
  const withStream = hasStreams(data?.classes.find((c) => c.id === form.classId));

  // Parent and student share the login of the parent, unless the school wants it otherwise or no parent gets one
  const planned = studentsSignIn(rules, data?.classes.find((c) => c.id === form.classId));
  const ownLogin = planned || !parentLogin;

  const parentEmail: string = (parentLogin && form[`${parentLogin}Email`]?.trim()) || '';
  const parentPhone: string = (parentLogin && form[`${parentLogin}Phone`]?.trim()) || '';
  useEffect(() => {
    setParentKnown(undefined);
    if (id || (!parentEmail && !parentPhone)) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      const found = await studentService.findParentLogin(parentEmail, parentPhone).catch(() => null);
      if (current && found?.exists) setParentKnown(found.name || '-');
    }, 400);
    return () => { current = false; window.clearTimeout(timer); };
  }, [parentEmail, parentPhone, id]);

  const uploads = async (studentId: string) => {
    if (photo) await studentService.uploadStudentPhoto(studentId, photo);
    await studentDocumentService.addAll(studentId, documents, (d) => setDocuments((list) => list.filter((x) => x.id !== d.id)));
  };

  /** Says what is left to do by hand, if anything. */
  const saveFacility = async (studentId: string) => {
    if (JSON.stringify(facility) === JSON.stringify(savedFacility)) return undefined;
    const { note } = await facilityService.choose(studentId, { ...facility, academicYear: id ? undefined : form.academicYear });
    const { amount, ...chosen } = facility;
    setFacility(chosen);
    setSavedFacility(chosen);
    return note;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isComplete(facility, rules)) {
      setSaveError(t('Complete the choice of hostel or transport.'));
      window.scrollTo(0, 0);
      return;
    }
    // Someone who is already a student can still be edited; their page says what is missing
    const missing = id || savedId ? [] : missingCopies(rules, documents.map((d) => d.name), form.previousSchool);
    if (missing.length) {
      setSaveError(t('Your school needs these documents for admission: {names}. Scan them or choose a file under "Documents".', { names: missing.map((x) => t(x)).join(', ') }));
      window.scrollTo(0, 0);
      return;
    }
    setSaving(true);
    setSaveError('');
    let studentId = id || savedId;
    let step = '';
    try {
      const values = {
        ...form,
        customFields: custom,
        rollNumber: ownRollNumber ? form.rollNumber?.trim() || undefined : undefined,
        stream: withStream || !newClass ? form.stream : '',
      } as any;
      if (studentId) {
        if (!values.aadhaarNumber) delete values.aadhaarNumber;
        await studentService.partialUpdateStudent(studentId, values);
      } else {
        const result = await studentService.createStudentWithCredentials({
          student: { ...values, schoolId: user?.schoolId },
          studentPassword: (ownLogin && password) || undefined,
          createParentAccount: !!parentLogin,
          parentAccountType: parentLogin || undefined,
          parentPassword: parentPassword || undefined,
          sendEmailToParents: true,
        });
        studentId = result.student.id;
        // The student exists now: if a later step fails, saving again must not create a second one
        setSavedId(studentId);
        setCredentials(result.credentialsCreated);
        if (withFee) {
          step = t('The student was saved, but the admission fee was not:');
          const items = feeItems.filter((i) => i.itemName.trim() && Number(i.itemAmount) > 0);
          if (items.length) {
            await feeService.createAdmissionFee({ studentId, academicYear: form.academicYear, feeItems: items, discount: Number(discount) || 0, dueDate: feeDue || undefined, instalments: admissionParts });
          }
        }
        step = t('The student was saved, but the hostel or transport was not:');
        await saveFacility(studentId);
        if (result.credentialsCreated.length) {
          step = t('The student was saved, but a file was not:');
          await uploads(studentId);
          return; // the dialog with the logins goes on to the student
        }
      }
      step = t('The student was saved, but the hostel or transport was not:');
      const note = await saveFacility(studentId);
      step = t('The student was saved, but a file was not:');
      await uploads(studentId);
      if (note) {
        setSaveError(`${t('The student was saved.')} ${t(note)}`);
        window.scrollTo(0, 0);
        return;
      }
      navigate(`/students/${studentId}`, { replace: true });
    } catch (err) {
      setSaveError([step, errorText(err)].filter(Boolean).join(' '));
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  };

  const person = (who: ParentType, title: string) => (
    <>
      <h6 className="text-muted">{t(title)}</h6>
      <Row>
        {input(`${who}Name` as keyof FormData, 'Name', { md: 3 })}
        {input(`${who}Phone` as keyof FormData, 'Mobile number', { md: 3, type: 'tel', required: !id && parentLogin === who && !parentEmail, hint: !id && parentLogin === who ? 'The parent can sign in with it.' : undefined })}
        {input(`${who}Email` as keyof FormData, 'Email', { md: 3, type: 'email' })}
        {who === 'guardian' ? input('guardianRelation', 'Relation', { md: 3 }) : input(`${who}Occupation` as keyof FormData, 'Occupation', { md: 3 })}
      </Row>
    </>
  );
  const idNumber = (name: string) => form.idNumbers?.find((n) => n.name.toLowerCase() === name.toLowerCase())?.number || '';
  const setIdNumber = (name: string, number: string) =>
    change({ idNumbers: [...(form.idNumbers || []).filter((n) => n.name.toLowerCase() !== name.toLowerCase()), { name, number }] });
  /** The numbers the school asks for, and those this student already has. */
  const numbers = askedNumbers(rules).map((p) => ({ name: p.name, required: !id && isNeeded(p, 'number', form.previousSchool) }));
  const saved = data?.student;
  [...(saved?.apaarId ? ['APAAR ID card'] : []), ...(saved?.birthCertificateNumber ? ['Birth certificate'] : []), ...numbersOf]
    .filter((name) => !numbers.some((n) => n.name.toLowerCase() === name.toLowerCase()))
    .forEach((name) => numbers.push({ name, required: false }));
  const neededCopies = id ? [] : missingCopies(rules, documents.map((d) => d.name), form.previousSchool);
  const admissionParts = parts ?? (rules?.feePlans.find((p) => p.feeType === 'ADMISSION')?.instalments || 1);
  const total = feeItems.reduce((sum, i) => sum + (Number(i.itemAmount) || 0), 0) - (Number(discount) || 0);

  return (
    <Page
      title={t(id ? 'Edit student' : 'New student')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      {data && (
        <Form onSubmit={save}>
          <Section title="Student">
            <Row>
              {input('firstName', 'First name', { md: 4, required: true })}
              {input('lastName', 'Last name', { md: 4 })}
              {input('email', 'Email', { md: 4, type: 'email', hint: (id ? data.student?.ownLogin !== false : ownLogin) ? 'Can stay empty. The student can always sign in with the admission number.' : 'Can stay empty.' })}
              {input('dateOfBirth', 'Date of birth', { md: 4, type: 'date', max: today })}
              {select('gender', 'Gender', GENDERS, { md: 4, empty: 'Choose' })}
              {select('bloodGroup', 'Blood group', BLOOD_GROUPS, { md: 4, empty: 'Not known' })}
              {input('phone', 'Phone', { md: 4, type: 'tel' })}
              {input('nationality', 'Nationality', { md: 4 })}
              {select('religion', 'Religion', RELIGIONS, { md: 4, empty: 'Choose' })}
              <Col md={6}>
                <Form.Group className="mb-3" controlId="photo">
                  <Form.Label>{t('Photo')}</Form.Label>
                  <Form.Control type="file" accept="image/*" onChange={(e) => setPhoto((e.target as HTMLInputElement).files?.[0])} />
                </Form.Group>
              </Col>
            </Row>
          </Section>
          <Section title="Class and admission">
            <Row>
              {select('classId', 'Class', data.classes.map((c) => ({ value: c.id, label: classLabel(c) })), { md: 4, empty: 'No class yet' })}
              <Col md={4}>
                <Form.Group className="mb-3" controlId="rollNumber">
                  <Form.Label>{t('Roll number')}</Form.Label>
                  <InputGroup>
                    <Form.Control
                      disabled={!ownRollNumber}
                      required={ownRollNumber}
                      value={ownRollNumber || !newClass ? form.rollNumber || '' : ''}
                      placeholder={ownRollNumber || (id && !newClass) ? '' : t(form.classId ? 'Given when you save' : 'Given with the class')}
                      onChange={(e) => change({ rollNumber: e.target.value })}
                    />
                    <Button
                      variant="outline-secondary"
                      aria-label={`${t('Roll number')}: ${t(ownRollNumber ? 'Automatic' : 'Edit')}`}
                      onClick={() => {
                        change({ rollNumber: ownRollNumber || newClass ? data.student?.rollNumber || '' : form.rollNumber });
                        setOwnRollNumber(!ownRollNumber);
                      }}
                    >
                      {t(ownRollNumber ? 'Automatic' : 'Edit')}
                    </Button>
                  </InputGroup>
                  <Form.Text className="text-muted">{t('The next free number of the class is given automatically.')}</Form.Text>
                </Form.Group>
              </Col>
              {input('academicYear', 'Academic year', { md: 4 })}
              {input('admissionNumber', 'Admission number', { md: 4, hint: id ? undefined : 'Leave empty to get the next number in the format of the school.' })}
              {input('admissionDate', 'Admission date', { md: 4, type: 'date' })}
              {withStream && input('stream', 'Stream', { md: 4 })}
              {input('previousSchool', 'Previous school', { md: 4 })}
              {input('previousClass', 'Previous class', { md: 4 })}
              {input('previousPercentage', 'Previous result (%)', { md: 4, type: 'number', min: 0, max: 100, step: 0.01 })}
            </Row>
          </Section>
          {(rules?.hostelEnabled || rules?.transportEnabled || savedFacility.hostelId || savedFacility.transportKm) && (
            <Section title="Hostel and transport">
              <FacilityChooser value={facility} onChange={setFacility} current={savedFacility} hostels={data.hostels} gender={form.gender} office={office} />
            </Section>
          )}
          <Section title="Parents">
            {person('father', 'Father')}
            {person('mother', 'Mother')}
            {person('guardian', 'Guardian')}
          </Section>
          <Section title="Address">
            <Row>
              {input('addressLine1', 'Street', { md: 12 })}
              {input('city', 'City', { md: 4 })}
              {input('state', 'State', { md: 4 })}
              {input('zipCode', 'Postal code', { md: 4 })}
            </Row>
          </Section>
          {data.fields.length > 0 && (
            <Section title="More about the student"><CustomFieldInputs fields={data.fields} values={custom} onChange={setCustom} /></Section>
          )}
          {numbers.length > 0 && (
            <Section title="Government IDs">
              <Row>
                {numbers.map(({ name, required }) => {
                  const field = NUMBER_FIELDS[name];
                  return (
                    <React.Fragment key={name}>
                      {field === 'aadhaarNumber' && input(field, 'Aadhaar number', { required, pattern: '\\d{12}', maxLength: 12, hint: id ? 'Leave empty to keep the saved number.' : '12 digits' })}
                      {field === 'apaarId' && input(field, 'APAAR ID', { required, pattern: '[A-Z0-9]{12}', maxLength: 12, hint: '12 letters or digits' })}
                      {field === 'birthCertificateNumber' && input(field, 'Birth certificate number', { required })}
                      {!field && (
                        <Col md={6}>
                          <Form.Group className="mb-3" controlId={`number-${name}`}>
                            <Form.Label>{t('{name}: number', { name: t(name) })}{required && <span className="text-danger"> *</span>}</Form.Label>
                            <Form.Control required={required} maxLength={50} value={idNumber(name)} onChange={(e) => setIdNumber(name, e.target.value)} />
                          </Form.Group>
                        </Col>
                      )}
                    </React.Fragment>
                  );
                })}
              </Row>
            </Section>
          )}
          <Section title="Documents" hint={neededCopies.length ? 'You can add the others later on the page of the student.' : 'Optional. You can also add them later on the page of the student.'}>
            {neededCopies.length > 0 && <Alert variant="info" className="py-2">{t('Compulsory: {names}', { names: neededCopies.map((x) => t(x)).join(', ') })}</Alert>}
            <DocumentPicker documents={documents} onChange={setDocuments} disabled={saving} previousSchool={form.previousSchool} />
          </Section>
          {!id && !savedId && (
            <>
              <Section title="Logins" hint="Without a password here, one is made up and shown to you after saving.">
                <p>{t(planned ? 'In this class the student has a login of their own, next to that of the parent.'
                  : parentLogin ? 'Parent and student use one login: that of the parent.'
                    : 'Without a login for a parent, the student gets one and signs in with the admission number.')}</p>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="parentLogin">
                      <Form.Label>{t('Login for a parent')}</Form.Label>
                      <Form.Select value={parentLogin} onChange={(e) => setParentLogin(e.target.value as ParentType | '')}>
                        <option value="father">{t('Father')}</option>
                        <option value="mother">{t('Mother')}</option>
                        <option value="guardian">{t('Guardian')}</option>
                        <option value="">{t('None')}</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  {office && parentLogin && !parentKnown && (
                    <Col md={6}>
                      <Form.Group className="mb-3" controlId="parentPassword">
                        <Form.Label>{t('Password of the parent')}</Form.Label>
                        <Form.Control type="text" autoComplete="off" minLength={8} value={parentPassword} onChange={(e) => setParentPassword(e.target.value)} />
                      </Form.Group>
                    </Col>
                  )}
                  {ownLogin && (
                    <Col md={6}>
                      <Form.Group className="mb-3" controlId="studentPassword">
                        <Form.Label>{t('Password of the student')}</Form.Label>
                        <Form.Control type="text" autoComplete="off" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
                      </Form.Group>
                    </Col>
                  )}
                </Row>
                {parentKnown && <Alert variant="info" className="mb-0">{t('This parent already has a login, in the name of {name}. The student is added to it. If that is someone else, check the mobile number and the email.', { name: parentKnown })}</Alert>}
              </Section>
              {!office && <Alert variant="info">{t('The admission fee is added by the accountant or the admin.')}</Alert>}
              {office && <Section title="Admission fee" hint="The items come from Settings and can be changed here for this student.">
                <Form.Check id="withFee" className="mb-3" type="switch" label={t('Create the admission fee now')} checked={withFee} onChange={(e) => setWithFee(e.target.checked)} />
                {withFee && (
                  <>
                    {feeItems.map((item, i) => (
                      <Row key={i} className="g-2 mb-2">
                        <Col xs={7}><Form.Control aria-label={`${t('Item')} ${i + 1}`} value={item.itemName} onChange={(e) => setFeeItems(feeItems.map((x, n) => (n === i ? { ...x, itemName: e.target.value } : x)))} /></Col>
                        <Col xs={4}><Form.Control type="number" min={0} step="0.01" aria-label={`${t('Amount')} ${i + 1}`} value={item.itemAmount || ''} onChange={(e) => setFeeItems(feeItems.map((x, n) => (n === i ? { ...x, itemAmount: Number(e.target.value) } : x)))} /></Col>
                        <Col xs={1}><Button variant="link" className="text-danger" aria-label={`${t('Remove')} ${i + 1}`} onClick={() => setFeeItems(feeItems.filter((_, n) => n !== i))}><i className="bi bi-x-lg"></i></Button></Col>
                      </Row>
                    ))}
                    <Button size="sm" variant="link" className="p-0 mb-3" onClick={() => setFeeItems([...feeItems, { itemName: '', itemAmount: 0 }])}>{t('Add an item')}</Button>
                    <Row>
                      <Col md={4}><Form.Group controlId="feeDiscount"><Form.Label>{t('Discount')}</Form.Label><Form.Control type="number" min={0} step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} /></Form.Group></Col>
                      <Col md={4}><Form.Group controlId="feeDue"><Form.Label>{t('Due date')}</Form.Label><Form.Control type="date" value={feeDue} onChange={(e) => setFeeDue(e.target.value)} /></Form.Group></Col>
                      <Col md={4}><Form.Group controlId="feeParts"><Form.Label>{t('Number of parts')}</Form.Label><Form.Control type="number" required min={1} max={12} value={admissionParts || ''} onChange={(e) => setParts(Math.min(12, Number(e.target.value)))} /></Form.Group></Col>
                      <Col xs={12} className="mt-3"><strong>{t('Total')}: {money(total)}</strong></Col>
                    </Row>
                  </>
                )}
              </Section>}
            </>
          )}
          <div className="d-flex gap-2 mb-4">
            <Button type="submit" disabled={saving || !rules}>{saving ? t('Saving...') : t('Save')}</Button>
            <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Cancel')}</Button>
          </div>
        </Form>
      )}
      <CredentialsModal show={credentials.length > 0 && !saving} credentials={credentials} onHide={() => { setCredentials([]); if (!saveError) navigate(`/students/${savedId}`, { replace: true }); }} />
    </Page>
  );
};
