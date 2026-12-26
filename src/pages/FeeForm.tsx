import React, { useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { StudentPicker } from '../components/StudentPicker';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { feeService } from '../services/feeService';
import { Fee, FeeStudent } from '../types';
import { classLabel, readable } from '../utils/format';

const TYPES = ['TUITION', 'ADMISSION', 'EXAMINATION', 'TRANSPORT', 'LIBRARY', 'LABORATORY', 'SPORTS', 'HOSTEL', 'OTHER'];

const searchStudents = (query: string) => feeService.students({ query });

export const FeeForm: React.FC = () => {
  const { id } = useParams();
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { rules, money } = useSchool();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [form, setForm] = useState<Partial<Fee>>({ feeType: 'TUITION' });
  const [target, setTarget] = useState('student');
  const [student, setStudent] = useState<FeeStudent | null>(null);
  const [saving, setSaving] = useState('');
  const [saveError, setSaveError] = useState('');
  const { input, select } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));

  const { data, loading, error } = useLoad(async () => {
    const [classes, options, fee, payer] = await Promise.all([feeService.classes(), feeService.options(), id ? feeService.getById(id) : null, id ? feeService.payer(id) : null]);
    return { classes: classes.filter((c) => c.isActive), options, fee, student: payer?.student || null };
  }, [id, user?.schoolId]);

  useEffect(() => {
    if (!data) return;
    if (data.fee) {
      setForm({ ...data.fee, dueDate: data.fee.dueDate?.slice(0, 10) });
      setStudent(data.student);
    } else {
      setForm((f) => ({ academicYear: data.options.academicYear, ...f }));
    }
  }, [data]);

  // The usual fee of the class is a suggestion for tuition only
  const chosenClass = data?.classes.find((c) => c.id === (target === 'class' ? form.classId : student?.classId));
  const suggestion = !id && form.feeType === 'TUITION' && !form.amount && chosenClass?.fees;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (target === 'student' && !student) {
      setSaveError(t('Choose a student first.'));
      return;
    }
    setSaveError('');
    setSaving(t('Saving...'));
    try {
      if (id) {
        // The items no longer add up when the amount was changed
        await feeService.update(id, form.amount === data?.fee?.amount ? form : { ...form, feeItems: undefined });
      } else if (target === 'student') {
        await feeService.create({ ...form, studentId: student!.id, classId: student!.classId });
      } else {
        const students = await feeService.students({ classId: form.classId! });
        if (!students.length) throw new Error(t('There are no students in this class'));
        let done = 0;
        try {
          for (const s of students) {
            await feeService.create({ ...form, studentId: s.id, classId: s.classId });
            done++;
            setSaving(`${done} / ${students.length}`);
          }
        } catch (err) {
          throw new Error(`${errorText(err)} ${t('{done} of {total} fees were created.', { done, total: students.length })}`);
        }
      }
      navigate('/fees', { replace: true });
    } catch (err) {
      setSaveError(errorText(err));
    } finally {
      setSaving('');
    }
  };

  const terms = (rules?.feeTerms || []).map((x) => ({ value: x, label: x }));
  return (
    <Page
      title={t(id ? 'Edit fee' : 'New fee')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      {data && (
        <Form onSubmit={save}>
          <Section title="For whom">
            {id ? <strong>{[student && `${student.firstName} ${student.lastName}`, student?.className].filter(Boolean).join(' • ')}</strong> : (
              <>
                <div className="mb-3">
                  <Form.Check inline type="radio" name="target" id="target-student" label={t('One student')} checked={target === 'student'} onChange={() => setTarget('student')} />
                  <Form.Check inline type="radio" name="target" id="target-class" label={t('Every student of a class')} checked={target === 'class'} onChange={() => setTarget('class')} />
                </div>
                {target === 'student'
                  ? <StudentPicker value={student} onChange={setStudent} search={searchStudents} />
                  : <Row>{select('classId', 'Class', data.classes.map((c) => ({ value: c.id, label: `${classLabel(c)} (${c.studentCount})` })), { required: true, empty: 'Choose a class' })}</Row>}
              </>
            )}
          </Section>
          <Section title="Fee">
            <Row>
              {select('feeType', 'Type', TYPES.map((x) => ({ value: x, label: readable(x) })), { md: 4 })}
              {input('feeDescription', 'Description', { md: 8 })}
              {input('amount', 'Amount', { md: 4, type: 'number', min: 0, step: 0.01, required: true, hint: data.fee?.feeItems?.length ? 'This fee has items. A new amount replaces them.' : undefined })}
              {office && input('discountAmount', 'Discount', { md: 4, type: 'number', min: 0, max: form.amount, step: 0.01 })}
              {office && input('discountReason', 'Remarks', { md: 4 })}
              {input('dueDate', 'Due date', { md: 4, type: 'date', required: true })}
              {terms.length ? select('term', 'Term', terms, { md: 4, empty: 'None' }) : input('term', 'Term', { md: 4 })}
              {input('academicYear', 'Academic year', { md: 4 })}
            </Row>
            {data.fee && !data.fee.paidAmount && (
              <Form.Check
                type="switch" id="waived" className="mb-3" label={t('Waived: nothing has to be paid')} checked={form.status === 'WAIVED'}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.checked ? 'WAIVED' : 'PENDING' }))}
              />
            )}
            {suggestion && (
              <Button variant="link" className="p-0 mb-2" onClick={() => setForm((f) => ({ ...f, amount: suggestion }))}>
                {t('Use the fee of the class: {amount}', { amount: money(suggestion) })}
              </Button>
            )}
            <Col><strong>{t('Total')}: {money((form.amount || 0) - (form.discountAmount || 0))}</strong></Col>
          </Section>
          <div className="d-flex gap-2 mb-4">
            <Button type="submit" disabled={!!saving}>{saving || t('Save')}</Button>
            <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Cancel')}</Button>
          </div>
        </Form>
      )}
    </Page>
  );
};
