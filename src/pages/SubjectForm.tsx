import React, { useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckList, Section, useFields } from '../components/Fields';
import { Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { classService } from '../services/classService';
import { subjectService } from '../services/subjectService';
import { teacherService } from '../services/teacherService';
import { Subject } from '../types';
import { classLabel, fullName } from '../utils/format';

const TYPES = [
  { value: 'CORE', label: 'Core' }, { value: 'ELECTIVE', label: 'Elective' },
  { value: 'OPTIONAL', label: 'Optional' }, { value: 'CO_CURRICULAR', label: 'Co Curricular' },
];

export const SubjectForm: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [form, setForm] = useState<Partial<Subject>>({ type: 'CORE', isActive: true });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const { input, select, check } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  const { data, loading, error } = useLoad(async () => {
    const [classes, teachers, subject] = await Promise.all([classService.getAllClasses(), teacherService.list(), id ? subjectService.getById(id) : null]);
    return { classes: classes.filter((c) => c.isActive), teachers: teachers.filter((x) => x.isActive), subject };
  }, [id, user?.schoolId]);
  useEffect(() => {
    if (data?.subject) setForm(data.subject);
  }, [data]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const payload = { ...form, classIds: form.classIds || [], teacherIds: form.teacherIds || [], schoolId: user?.schoolId };
      await (id ? subjectService.update(id, payload) : subjectService.create(payload));
      navigate('/subjects', { replace: true });
    } catch (err) {
      setSaveError(errorText(err));
      setSaving(false);
    }
  };

  return (
    <Page
      title={t(id ? 'Edit subject' : 'New subject')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      {data && (
        <Form onSubmit={save}>
          <Section title="Subject">
            <Row>
              {input('name', 'Name', { required: true })}
              {input('code', 'Code', { required: true, hint: 'A short name, such as MATH5.' })}
              {select('type', 'Type', TYPES)}
              {input('category', 'Category')}
              {input('credits', 'Credits', { type: 'number', min: 0 })}
              {input('totalHours', 'Hours per year', { type: 'number', min: 0 })}
              {input('description', 'Description', { md: 12, rows: 2 })}
              {input('syllabus', 'Syllabus', { md: 12, rows: 4 })}
              <Col md={6}><CheckList id="class" label="Classes" options={data.classes.map((c) => ({ value: c.id, label: classLabel(c) }))} selected={form.classIds} onChange={(classIds) => setForm((f) => ({ ...f, classIds }))} /></Col>
              <Col md={6}><CheckList id="teacher" label="Teachers" options={data.teachers.map((x) => ({ value: x.id, label: fullName(x) }))} selected={form.teacherIds} onChange={(teacherIds) => setForm((f) => ({ ...f, teacherIds }))} /></Col>
              {check('isActive', 'Active')}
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
