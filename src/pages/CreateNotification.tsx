import React, { useState } from 'react';
import { Button, Form, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { CheckList, Section, useFields } from '../components/Fields';
import { TYPE_ICONS } from '../components/NotificationBell';
import { Page } from '../components/Page';
import { StudentPicker } from '../components/StudentPicker';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { notificationService } from '../services/notificationService';
import { NotificationCreateRequest, Student } from '../types';
import { classLabel, readable } from '../utils/format';
import { loadExamClasses } from './ExamForm';

const ROLES = ['STUDENT', 'PARENT', 'TEACHER', 'ADMIN'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const CreateNotification: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  // The whole school and all people with a role are for the office
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const [form, setForm] = useState<NotificationCreateRequest>({ title: '', message: '', type: 'ANNOUNCEMENT', priority: 'MEDIUM' });
  const [target, setTarget] = useState(office ? 'all' : 'classes');
  const [roles, setRoles] = useState<string[]>([]);
  const [classIds, setClassIds] = useState<string[]>([]);
  const [student, setStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const { input, select } = useFields(form, (part) => setForm((f) => ({ ...f, ...part })));
  const { data: classes, loading, error } = useLoad(() => loadExamClasses(office), [office, user?.schoolId]);

  const targets = [
    ...(office ? [['all', 'Everyone in the school'], ['roles', 'Everyone with a role']] : []),
    ['classes', 'Classes'],
    ['student', 'One student'],
  ];

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const to =
      target === 'all' ? { sendToAll: true }
      : target === 'roles' ? { recipientRoles: roles }
      : target === 'classes' ? { recipientClasses: classIds }
      : { recipientIds: student?.userId ? [student.userId] : [] };
    if (Object.values(to).some((x) => Array.isArray(x) && !x.length)) {
      setSaveError(t(target === 'student' && student ? 'This student has no login.' : 'Choose who should get the message.'));
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await notificationService.create({ ...form, link: form.link?.trim() || undefined, ...to });
      navigate('/notifications', { replace: true });
    } catch (err) {
      setSaveError(errorText(err));
      setSaving(false);
    }
  };

  return (
    <Page
      title={t('Write a message')}
      actions={<Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Back')}</Button>}
      error={error || saveError}
      onCloseError={saveError ? () => setSaveError('') : undefined}
      loading={loading}
    >
      <Form onSubmit={send}>
        <Section title="Who gets it">
          <div className="mb-3">
            {targets.map(([value, label]) => (
              <Form.Check key={value} inline type="radio" name="target" id={`target-${value}`} label={t(label)} checked={target === value} onChange={() => setTarget(value)} />
            ))}
          </div>
          {target === 'roles' && <CheckList id="role" label="Roles" options={ROLES.map((r) => ({ value: r, label: t(readable(r)) }))} selected={roles} onChange={setRoles} />}
          {target === 'classes' && <CheckList id="class" label="Classes" options={(classes || []).map((c) => ({ value: c.id, label: classLabel(c) }))} selected={classIds} onChange={setClassIds} />}
          {target === 'student' && <StudentPicker value={student} onChange={setStudent} />}
        </Section>
        <Section title="Message">
          <Row>
            {input('title', 'Title', { md: 12, required: true, maxLength: 150 })}
            {input('message', 'Message', { md: 12, required: true, rows: 5 })}
            {select('type', 'Type', Object.keys(TYPE_ICONS).map((x) => ({ value: x, label: readable(x) })), { md: 4 })}
            {select('priority', 'Priority', PRIORITIES.map((x) => ({ value: x, label: readable(x) })), { md: 4, hint: 'Urgent messages are also sent by e-mail.' })}
            {input('link', 'Link', { md: 4, placeholder: 'https://', pattern: '(https?://|/).+' })}
          </Row>
        </Section>
        <div className="d-flex gap-2 mb-4">
          <Button type="submit" disabled={saving}><i className="bi bi-send me-2"></i>{saving ? t('Sending...') : t('Send')}</Button>
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>{t('Cancel')}</Button>
        </div>
      </Form>
    </Page>
  );
};
