import { useState } from 'react';
import { Form } from 'react-bootstrap';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { loadExamClasses } from '../pages/ExamForm';
import { classLabel } from '../utils/format';

/** The classes a member of staff may work with, and a list to choose one of them. */
export function useClassPicker() {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const { data, loading, error } = useLoad(() => loadExamClasses(office), [user?.schoolId, office]);
  const [chosen, setChosen] = useState('');
  const classes = data || [];
  const current = classes.find((c) => c.id === chosen) || classes[0];
  const picker = (
    <Form.Select aria-label={t('Class')} value={current?.id || ''} onChange={(e) => setChosen(e.target.value)}>
      {classes.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
    </Form.Select>
  );
  return { office, classes, classId: current?.id || '', current, picker, loading, error };
}
