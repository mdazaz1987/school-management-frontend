import React from 'react';
import { Card, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { useLoad } from '../hooks/useLoad';
import { diaryService } from '../services/diaryService';
import { isOn } from '../utils/features';
import { addDays, formatDate, parseDate } from '../utils/format';

/** The homework of the last day the class diary was written, for the dashboards. Nothing shows without any. */
export const HomeworkCard: React.FC<{ classId?: string; to: string; title?: string }> = ({ classId, to, title }) => {
  const { t } = useLang();
  const { rules, today } = useSchool();
  const wanted = !!classId && isOn(rules, 'diary');
  const { data } = useLoad(async () => (wanted ? diaryService.list(classId!, addDays(today, -6), today) : []), [wanted, classId, today]);
  const given = (data || []).filter((e) => e.homework);
  if (!given.length) return null;
  const day = given.reduce((latest, e) => (e.date > latest ? e.date : latest), '');

  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center gap-2">
        <div>
          <h5 className="mb-0">{t('Homework')}{title && `: ${title}`}</h5>
          <small className="text-muted">{day === today ? t('Today') : `${parseDate(day)?.toLocaleDateString(undefined, { weekday: 'long' })}, ${formatDate(day)}`}</small>
        </div>
        <Link to={to} className="small">{t('Class diary')}</Link>
      </Card.Header>
      <ListGroup variant="flush">
        {given.filter((e) => e.date === day).map((e) => (
          <ListGroup.Item key={e.id}>
            <strong>{e.subject || t('For the whole class')}</strong>
            <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{e.homework}</div>
          </ListGroup.Item>
        ))}
      </ListGroup>
    </Card>
  );
};
