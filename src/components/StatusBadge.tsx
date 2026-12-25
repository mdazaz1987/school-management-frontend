import React from 'react';
import { Badge } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { readable } from '../utils/format';

const COLORS: Record<string, string> = {
  PRESENT: 'success', PASS: 'success', PASSED: 'success', PAID: 'success', GRADED: 'success', APPROVED: 'success',
  ADMIN_APPROVED: 'success', TEACHER_APPROVED: 'info', PRINCIPAL_APPROVED: 'info', PARENT_APPROVED: 'info',
  ABSENT: 'danger', FAIL: 'danger', FAILED: 'danger', OVERDUE: 'danger', REJECTED: 'danger',
  LATE: 'warning', LATE_SUBMISSION: 'warning', PENDING: 'warning', PARTIAL: 'warning',
  USED: 'info', EXCUSED: 'info', SUBMITTED: 'info', RESUBMITTED: 'info',
};

export const StatusBadge: React.FC<{ status?: string | null; className?: string }> = ({ status, className }) => {
  const { t } = useLang();
  if (!status) return <>-</>;
  const color = COLORS[status] || (status.includes('REJECT') ? 'danger' : 'secondary');
  return (
    <Badge bg={color} text={color === 'warning' ? 'dark' : undefined} className={className}>
      {t(readable(status))}
    </Badge>
  );
};
