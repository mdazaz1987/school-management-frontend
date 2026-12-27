import React from 'react';
import { Alert, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { schoolYearService } from '../services/schoolYearService';
import { formatDate } from '../utils/format';

/** Tells the admin when it is time to start the new school year. */
export const SchoolYearReminder: React.FC<{ schoolId?: string }> = ({ schoolId }) => {
  const { t } = useLang();
  const navigate = useNavigate();
  const { data } = useLoad(() => schoolYearService.due(), [schoolId]);
  if (!data?.due && !data?.unfinished) return null;
  return (
    <Alert variant={data.unfinished ? 'danger' : 'info'} className="d-flex flex-wrap justify-content-between align-items-center gap-2">
      <span>
        <i className="bi bi-mortarboard me-2"></i>
        {data.unfinished ? t('The start of the new school year is not finished.')
          : t('The school year {year} begins on {date}. Move the students to their new classes.', { year: data.toYear || '', date: formatDate(data.firstDay) })}
      </span>
      <Button size="sm" variant={data.unfinished ? 'danger' : 'primary'} onClick={() => navigate('/school-year')}>{t('New school year')}</Button>
    </Alert>
  );
};
