import React from 'react';
import { Badge } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { CalendarEntry } from '../services/calendarService';

const KINDS: Record<CalendarEntry['type'], { label: string; icon: string; color: string }> = {
  HOLIDAY: { label: 'Holiday', icon: 'bi-sun', color: 'success' },
  EVENT: { label: 'Event', icon: 'bi-calendar-event', color: 'info' },
  EXAM: { label: 'Exam', icon: 'bi-clipboard-check', color: 'warning' },
};

export const CalendarIcon: React.FC<{ type: CalendarEntry['type'] }> = ({ type }) => <i className={`bi ${KINDS[type].icon} text-primary fs-4 me-3`}></i>;

export const CalendarBadge: React.FC<{ type: CalendarEntry['type'] }> = ({ type }) => {
  const { t } = useLang();
  return <Badge bg={KINDS[type].color} text={type === 'EXAM' ? 'dark' : undefined}>{t(KINDS[type].label)}</Badge>;
};
