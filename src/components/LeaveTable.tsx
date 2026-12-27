import React from 'react';
import { Button, Form, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { Leave, leaveService, withPay } from '../services/leaveService';
import { isHalfDay } from '../utils/attendanceYear';
import { formatDate, readable } from '../utils/format';
import { Attachments } from './Attachments';
import { Empty } from './Page';
import { StatusBadge } from './StatusBadge';

export const leaveDays = (l: { startDate: string; endDate: string }) =>
  l.startDate === l.endDate ? formatDate(l.startDate) : `${formatDate(l.startDate)} - ${formatDate(l.endDate)}`;

/** Below the days of a leave: which half of the day it is. */
export const HalfDay: React.FC<{ leave: Leave }> = ({ leave }) => {
  const { t } = useLang();
  return isHalfDay(leave) ? <div className="small text-muted">{t(leave.dayPart === 'MORNING' ? 'Morning' : 'Afternoon')}</div> : null;
};

/** The letter or doctor's note sent with a leave. */
export const LeaveFile: React.FC<{ leave: Leave }> = ({ leave }) => (
  <Attachments files={leave.attachment ? [leave.attachment] : []} load={() => leaveService.file(leave.id)} />
);

/** Can still be withdrawn: not decided yet, or approved and not started. */
const isOpen = (l: Leave, today: string) =>
  l.status === 'PENDING_PARENT' || l.status === 'PENDING_PRINCIPAL' || l.status === 'PARENT_APPROVED' ||
  (l.status.endsWith('_APPROVED') && l.startDate > today);

/** What the last person who decided about it wrote. */
const lastComment = (l: Leave) => l.adminComments || l.teacherComments || l.principalComments || l.parentComments;

/** Own requests and what became of them. */
export const LeaveTable: React.FC<{ leaves: Leave[]; showName?: boolean; onCancel?: (leave: Leave) => void; onSetPaid?: (leave: Leave, paid: boolean) => void }> = ({ leaves, showName, onCancel, onSetPaid }) => {
  const { t } = useLang();
  const { today } = useSchool();
  if (leaves.length === 0) return <Empty icon="bi-calendar-x">{t('No leave requests')}</Empty>;
  return (
    <Table responsive hover className="mb-0 align-middle">
      <thead>
        <tr>
          {showName && <th>{t('Name')}</th>}
          <th>{t('Days')}</th>
          <th>{t('Leave Type')}</th>
          <th>{t('Reason')}</th>
          <th>{t('Status')}</th>
          {onSetPaid && <th>{t('With pay')}</th>}
          {onCancel && <th></th>}
        </tr>
      </thead>
      <tbody>
        {leaves.map((l) => (
          <tr key={l.id}>
            {showName && <td>{l.studentName || l.teacherName}</td>}
            <td className="text-nowrap">{leaveDays(l)}<HalfDay leave={l} /></td>
            <td>{t(readable(l.leaveType))}</td>
            <td>
              {l.reason}
              <LeaveFile leave={l} />
              {lastComment(l) && <div className="small text-muted"><i className="bi bi-chat-left-text me-1"></i>{lastComment(l)}</div>}
            </td>
            <td><StatusBadge status={l.status} /></td>
            {onSetPaid && (
              <td>
                {l.leaveType === 'OTHER'
                  ? <Form.Check type="switch" id={`paid-${l.id}`} aria-label={t('With pay')} checked={withPay(l)} onChange={(e) => onSetPaid(l, e.target.checked)} />
                  : t('Yes')}
              </td>
            )}
            {onCancel && (
              <td className="text-end">
                {isOpen(l, today) && (
                  <Button size="sm" variant="outline-danger" onClick={() => onCancel(l)}>{t('Withdraw')}</Button>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};
