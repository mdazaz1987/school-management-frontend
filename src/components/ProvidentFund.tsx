import React from 'react';
import { Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { EmploymentInfo } from '../types';
import { fundOf } from '../utils/providentFund';
import { useFields } from './Fields';

type Member = Pick<EmploymentInfo, 'salary' | 'pfMember' | 'uan' | 'pfWages'>;

/** Whether a teacher pays into the provident fund, and on what. Nothing where the school has none. */
export const ProvidentFundFields: React.FC<{ job: Member; onChange: (part: Partial<Member>) => void }> = ({ job, onChange }) => {
  const { t } = useLang();
  const { rules, money } = useSchool();
  const { input, check } = useFields(job, onChange);
  const fund = rules?.providentFund;
  if (!fund?.enabled) return null;
  const { employee, employer, wages } = fundOf(fund, job.salary, job.pfWages);
  return (
    <>
      <Row>{check('pfMember', 'Pays into the provident fund (PF)')}</Row>
      {job.pfMember ? (
        <>
          <Row>
            {input('uan', 'PF number (UAN)', { pattern: '[0-9 ]{12,16}', maxLength: 16, hint: '12 digits. It can be added later.' })}
            {input('pfWages', 'Basic pay and dearness allowance', { type: 'number', min: 0, max: job.salary, step: 0.01, hint: 'The part of the salary that counts for the PF. Empty: the whole salary.' })}
          </Row>
          {wages > 0 && (
            <p className="small text-muted">
              {t('For a full month: {employee} is taken off the salary ({percent}% of {wages}), and the school pays {employer} on top.', { employee: money(employee), percent: fund.employeePercent, wages: money(wages), employer: money(employer) })}
            </p>
          )}
        </>
      ) : !!job.salary && fund.wageCeiling > 0 && job.salary <= fund.wageCeiling && (
        <p className="small text-warning-emphasis">
          {t('Where the PF law covers the school, teachers with wages up to {limit} a month normally have to be in it.', { limit: money(fund.wageCeiling) })}
        </p>
      )}
    </>
  );
};
