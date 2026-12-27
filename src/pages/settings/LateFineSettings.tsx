import React from 'react';
import { Row } from 'react-bootstrap';
import { Section, useFields } from '../../components/Fields';
import { useLang } from '../../contexts/LangContext';
import { useSchool } from '../../contexts/SchoolContext';
import { LateFine } from '../../types';
import { formatDate } from '../../utils/format';
import { exampleFine, ruleText } from '../../utils/lateFine';

const PER = [
  { value: 'DAY', label: 'For every day' },
  { value: 'MONTH', label: 'For every month that has begun' },
  { value: 'ONCE', label: 'Once' },
];

/** Whether the school adds a fine to what is paid late, and how much. */
export const LateFineSettings: React.FC<{ value: LateFine; onChange: (value: LateFine) => void }> = ({ value, onChange }) => {
  const { t } = useLang();
  const { money, today } = useSchool();
  const change = (part: Partial<LateFine>) => onChange({ ...value, ...part, ...(part.enabled && !value.startsOn ? { startsOn: today } : {}) });
  const { input, select, check } = useFields(value, change);
  const example = exampleFine(value);
  return (
    <Section title="Late fine" hint="The app adds it by itself to what is paid after its day. Each part or month of a fee is counted by itself.">
      <Row>{check('enabled', 'Add a fine when a fee is paid late')}</Row>
      {value.enabled && (
        <>
          <Row>
            {input('amount', 'Late fine', { md: 4, type: 'number', min: 0.01, step: 'any', required: true })}
            {select('per', 'Charged', PER, { md: 4 })}
            {input('graceDays', 'Days free of a fine after the due date', { md: 4, type: 'number', min: 0, max: 365 })}
            {value.per !== 'ONCE' && input('maximum', 'At most for one part', { md: 4, type: 'number', min: 0, step: 'any', hint: 'Empty for no limit.' })}
            {input('startsOn', 'For what is due from', { md: 4, type: 'date', required: true, hint: 'What was due before this day never gets a fine.' })}
          </Row>
          {!!value.amount && (
            <p className="small text-muted mb-0">
              {ruleText(t, money, value)}{example && <> {t('Due on {due} and paid on {paid}: {fine}.', { due: formatDate(example.due), paid: formatDate(example.paid), fine: money(example.fine) })}</>}
            </p>
          )}
        </>
      )}
    </Section>
  );
};
