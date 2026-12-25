import React, { useEffect, useState } from 'react';
import { Button, Form, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { subjectsOf } from '../components/WorkPage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { examService } from '../services/examService';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { Exam, SchoolClass } from '../types';
import { classLabel, shortTime } from '../utils/format';

/** The office may set exams for every class, a teacher for their own. */
export const loadExamClasses = async (office: boolean): Promise<SchoolClass[]> =>
  office ? (await classService.getAllClasses()).filter((c) => c.isActive) : teacherService.getMyClasses();

export const ExamForm: React.FC = () => {
  const { id } = useParams();
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { rules } = useSchool();
  const navigate = useNavigate();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [form, setForm] = useState<Partial<Exam>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const { input, select } = useFields(form, (part) => setForm((f) => ({ ...f, ...part, ...('classId' in part ? { subjectId: '' } : {}) })));

  const { data, loading, error } = useLoad(async () => {
    const [classes, subjects, exam] = await Promise.all([loadExamClasses(office), subjectService.getAllSubjects(), id ? examService.getById(id) : null]);
    return { classes, subjects: subjects.filter((s) => s.isActive), exam };
  }, [id, user?.schoolId, office]);
  useEffect(() => {
    if (data?.exam) setForm({ ...data.exam, startTime: shortTime(data.exam.startTime), endTime: shortTime(data.exam.endTime) });
  }, [data]);
  useEffect(() => {
    if (!id && rules) setForm((f) => ({ academicYear: rules.academicYear, ...f }));
  }, [id, rules]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.startTime && form.endTime && form.startTime >= form.endTime) {
      setSaveError(t('The end time must be after the start time.'));
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      const { name, classId, subjectId, examDate, startTime, endTime, totalMarks, passingMarks, academicYear, term, venue, instructions } = form;
      const payload = {
        name, classId, subjectId, examDate, totalMarks, passingMarks, academicYear, term, venue, instructions,
        startTime: startTime || undefined, endTime: endTime || undefined,
      };
      await (id ? examService.update(id, payload) : examService.create(payload));
      navigate('/exams', { replace: true });
    } catch (err) {
      setSaveError(errorText(err));
      setSaving(false);
    }
  };

  const cls = data?.classes.find((c) => c.id === form.classId);
  const subjects = subjectsOf(cls, data?.subjects || []);
  const current = data?.subjects.find((s) => s.id === form.subjectId);
  const options = (current && !subjects.includes(current) ? [...subjects, current] : subjects).map((s) => ({ value: s.id, label: s.name }));

  return (
    <Page
      title={t(id ? 'Edit exam' : 'New exam')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      {data && (
        <Form onSubmit={save}>
          <Section title="Exam">
            <Row>
              {input('name', 'Name', { required: true, placeholder: t('Half-yearly exam') })}
              {input('term', 'Term', { md: 3 })}
              {input('academicYear', 'Academic year', { md: 3 })}
              {select('classId', 'Class', data.classes.map((c) => ({ value: c.id, label: classLabel(c) })), { required: true, disabled: !!id, empty: 'Choose a class' })}
              {select('subjectId', 'Subject', options, { required: true, disabled: !form.classId, empty: 'Choose a subject' })}
              {input('examDate', 'Date', { md: 4, type: 'date', required: true })}
              {input('startTime', 'Starts at', { md: 4, type: 'time' })}
              {input('endTime', 'Ends at', { md: 4, type: 'time' })}
              {input('totalMarks', 'Total marks', { md: 4, type: 'number', min: 1, required: true })}
              {input('passingMarks', 'Marks needed to pass', { md: 4, type: 'number', min: 0, max: form.totalMarks, hint: 'Leave empty to use the pass percentage of the school.' })}
              {input('venue', 'Room', { md: 4 })}
              {input('instructions', 'Instructions for the students', { md: 12, rows: 3 })}
            </Row>
          </Section>
          <div className="d-flex gap-2 mb-4">
            <Button type="submit" disabled={saving}>{saving ? t('Saving...') : t('Save')}</Button>
            <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Cancel')}</Button>
          </div>
        </Form>
      )}
    </Page>
  );
};
