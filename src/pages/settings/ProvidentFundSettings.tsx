import React from 'react';
import { Button, Row } from 'react-bootstrap';
import { Section, useFields } from '../../components/Fields';
import { useLang } from '../../contexts/LangContext';
import { useSchool } from '../../contexts/SchoolContext';
import { ProvidentFund } from '../../types';

/** By the law of India since 17 September 2026. */
const BY_LAW = { employeePercent: 12, employerPercent: 12, wageCeiling: 25000 };

/** Whether the school has a provident fund, and what is paid into it. */
export const ProvidentFundSettings: React.FC<{ value: ProvidentFund; onChange: (value: ProvidentFund) => void }> = ({ value, onChange }) => {
  const { t } = useLang();
  const { today } = useSchool();
  const change = (part: Partial<ProvidentFund>) => onChange({ ...value, ...part, ...(part.enabled && !value.startsOn ? { startsOn: today.slice(0, 7) } : {}) });
  const { input, check } = useFields(value, change);
  const same = (Object.keys(BY_LAW) as (keyof typeof BY_LAW)[]).every((k) => value[k] === BY_LAW[k]);
  return (
    <Section title="Provident fund (PF)" hint="The part of the teacher is taken off the salary and shown on the payslip. You choose for each teacher whether they are in it.">
      <Row>{check('enabled', 'The school has a provident fund')}</Row>
      {value.enabled && (
        <>
          <Row>
            {input('employeePercent', 'Part of the teacher (%)', { md: 3, type: 'number', min: 0, max: 100, step: 'any', required: true })}
            {input('employerPercent', 'Part of the school (%)', { md: 3, type: 'number', min: 0, max: 100, step: 'any', required: true })}
            {input('wageCeiling', 'Monthly wage limit', { md: 3, type: 'number', min: 0, step: 'any', required: true, hint: '0 for no limit.' })}
            {input('startsOn', 'First month', { md: 3, type: 'month', required: true, hint: 'Salaries of earlier months stay without PF.' })}
          </Row>
          <p className="small text-muted mb-0">
            {t('By the law of India (EPF): 12% from the teacher and 12% from the school, on wages up to ₹25,000 a month since 17 September 2026.')}
            {!same && <Button variant="link" size="sm" className="p-0 ms-2 align-baseline" onClick={() => change(BY_LAW)}>{t('Use these numbers')}</Button>}
          </p>
        </>
      )}
    </Section>
  );
};
