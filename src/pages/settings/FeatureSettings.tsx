import React, { useState } from 'react';
import { Form } from 'react-bootstrap';
import { Section } from '../../components/Fields';
import { useLang } from '../../contexts/LangContext';
import { School, SchoolRules } from '../../types';
import { Feature, FEATURES, isOn } from '../../utils/features';
import { SaveBar } from './SaveBar';
import { useSaver } from './useSaver';

/** Saved in settings of their own, not in the list of what is switched off. */
const OWN_SETTING: Feature[] = ['messages', 'hostel', 'transport'];

/** The parts of the app that a school may do without. */
export const FeatureSettings: React.FC<{ rules: SchoolRules; save: (part: Partial<School>) => Promise<void> }> = ({ rules, save }) => {
  const { t } = useLang();
  const saver = useSaver();
  const [on, setOn] = useState<Feature[]>(() => FEATURES.map((f) => f.key).filter((key) => isOn(rules, key)));
  return (
    <Form onSubmit={(e) => {
      e.preventDefault();
      saver.run(() => save({ configuration: {
        disabledFeatures: FEATURES.map((f) => f.key).filter((key) => !OWN_SETTING.includes(key) && !on.includes(key)),
        hostelEnabled: on.includes('hostel'),
        transportEnabled: on.includes('transport'),
        parentMessagesEnabled: on.includes('messages'),
      } }));
    }}>
      <Section title="Features your school uses" hint="What is switched off disappears from every menu. Nothing is deleted; switch it on again and all is back.">
        {FEATURES.map((f) => (
          <Form.Check
            key={f.key}
            id={`feature-${f.key}`}
            type="switch"
            className="mb-3"
            checked={on.includes(f.key)}
            onChange={(e) => setOn(e.target.checked ? [...on, f.key] : on.filter((x) => x !== f.key))}
            label={<>{t(f.label)}<div className="small text-muted">{t(f.hint)}</div></>}
          />
        ))}
        <p className="small text-muted mb-0">{t('Always on: students, teachers, classes, timetable, attendance, leave, homework, exams, fees, documents, notifications and holidays.')}</p>
      </Section>
      <SaveBar saver={saver} />
    </Form>
  );
};
