import React from 'react';
import { useLang } from '../contexts/LangContext';
import { OfficeRequest } from '../services/requestService';
import { formatDate, formatDateTime } from '../utils/format';
import { Facts } from './Fields';
import { Paper, PrintNow } from './Paper';

/** The approved gate pass or certificate, sent to the printer. */
export const RequestPaper: React.FC<{ request: OfficeRequest; onDone: () => void }> = ({ request: r, onDone }) => {
  const { t } = useLang();
  const pass = r.kind === 'GATE_PASS';
  return (
    <PrintNow onDone={onDone}>
      <Paper title={pass ? t('Gate pass') : r.certificateName} signatures={pass ? [t('Parent')] : []}>
        <div className="d-flex justify-content-between mb-4">
          <span>{t('Number')}: <strong>{r.number}</strong></span>
          <span>{t('Date')}: {formatDate(r.issuedOn)}</span>
        </div>
        {pass ? (
          <Facts facts={[
            ['Student', <strong>{r.studentName}</strong>], ['Class', r.className], ['Admission number', r.admissionNumber],
            ['Leaves on', `${formatDate(r.date)} ${r.time}`], ['Picked up by', [r.pickupPerson, r.pickupPhone].filter(Boolean).join(', ')],
            ['Reason', r.reason], ['Left at', r.leftAt && formatDateTime(r.leftAt)],
          ]} />
        ) : <div className="certificate-text">{r.text}</div>}
      </Paper>
    </PrintNow>
  );
};
