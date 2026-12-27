import React, { useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckList, Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { SchoolClass } from '../types';
import { isMonthly } from '../utils/feePlan';
import { classLabel, fullName } from '../utils/format';

const FEE_PERIODS = [{ value: 'ANNUAL', label: 'Annual' }, { value: 'TERM', label: 'Term' }, { value: 'MONTHLY', label: 'Monthly' }];

export const ClassForm: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const navigate = useNavigate();
  const [form, setForm] = useState<Partial<SchoolClass>>({ isActive: true, feesType: 'ANNUAL', subjects: [] });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const { input, select, check } = useFields(form, (part) =>
    setForm((f) => ({ ...f, ...part, ...(part.section === undefined ? {} : { section: part.section.toUpperCase() }) })));

  const { data, loading, error } = useLoad(async () => {
    const [subjects, teachers, cls] = await Promise.all([
      subjectService.getAllSubjects(), teacherService.list(), id ? classService.getClassById(id) : null,
    ]);
    return { subjects: subjects.filter((s) => s.isActive), teachers, cls };
  }, [id, user?.schoolId]);

  // A new class is paid as Settings say
  const monthlyFees = isMonthly(rules, 'TUITION');
  useEffect(() => { if (!id && monthlyFees) setForm((f) => ({ ...f, feesType: 'MONTHLY' })); }, [id, monthlyFees]);

  useEffect(() => {
    if (!data?.cls) return;
    // Older classes hold the names of subjects and the login of the teacher; the form works with ids
    const listed = (data.cls.subjects || []).map((x) => data.subjects.find((s) => s.id === x || s.name === x)?.id || x);
    const linked = data.subjects.filter((s) => s.classIds?.includes(data.cls!.id)).map((s) => s.id);
    const subjects = Array.from(new Set([...listed, ...linked]));
    const teacher: any = data.teachers.find((x: any) => x.id === data.cls!.teacherId || x.userId === data.cls!.teacherId);
    setForm({ ...data.cls, subjects, teacherId: teacher?.id || data.cls.teacherId });
  }, [data]);

  useEffect(() => {
    if (!id && rules) setForm((f) => ({ academicYear: rules.academicYear, ...f }));
  }, [id, rules]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const payload = { ...form, schoolId: user?.schoolId, teacherId: form.teacherId || undefined };
      await (id ? classService.updateClass(id, payload) : classService.createClass(payload));
      navigate(id ? `/classes/${id}` : '/classes', { replace: true });
    } catch (err) {
      setSaveError(errorText(err));
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page
      title={t(id ? 'Edit class' : 'New class')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      {data && (
        <Form onSubmit={save}>
          <Section title="Class">
            <Row>
              {select('className', 'Class', rules?.classNames || [], { md: 4, required: true, empty: 'Choose a class' })}
              {input('section', 'Section', { md: 4, required: true, placeholder: 'A', maxLength: 20, hint: 'Only the letter or the name of the section, such as A.' })}
              {input('academicYear', 'Academic year', { md: 4, required: true })}
              {select('teacherId', 'Class teacher', data.teachers.filter((x) => x.isActive).map((x) => ({ value: x.id, label: fullName(x) })), { md: 4, empty: 'None' })}
              {input('room', 'Room', { md: 4 })}
              {input('capacity', 'Places', { md: 4, type: 'number', min: 1, hint: 'Leave empty for no limit.' })}
              {input('durationMonths', 'Duration in months', { md: 4, type: 'number', min: 1 })}
              {input('description', 'Description', { md: 12, rows: 2 })}
              <Col md={12}>
                <CheckList id="subject" label="Subjects" options={data.subjects.map((s) => ({ value: s.id, label: s.name }))} selected={form.subjects} onChange={(subjects) => setForm((f) => ({ ...f, subjects, subjectsChosen: true }))} />
              </Col>
            </Row>
            {form.className && form.section && <p className="mb-0">{t('Shown everywhere as')} <strong>{classLabel({ className: form.className, section: form.section.trim() })}</strong></p>}
          </Section>
          <Section title="Fee">
            <Row>
              {input('fees', 'Amount', { type: 'number', min: 0, step: 0.01, hint: 'Suggested when a fee is created for a student of this class.' })}
              {select('feesType', 'Paid', FEE_PERIODS)}
            </Row>
          </Section>
          <Section title="Roll numbers" hint="New students get the next number.">
            <Row>
              {input('rollNumberPrefix', 'Text before the number', { md: 4 })}
              {input('rollNumberWidth', 'Digits', { md: 4, type: 'number', min: 0, max: 8, hint: '3 gives 001, 002 and so on.' })}
              {input('nextRollNumber', 'Next number', { md: 4, type: 'number', min: 1 })}
            </Row>
          </Section>
          <Row>{check('isActive', 'Active', 'Only active classes can be chosen for students, exams and attendance.')}</Row>
          <div className="d-flex gap-2 mb-4">
            <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save')}</Button>
            <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Cancel')}</Button>
          </div>
        </Form>
      )}
    </Page>
  );
};
