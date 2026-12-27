import React, { useState } from 'react';
import { Col, Form } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

const WRITE = '\u0000write';

/** A list to choose from, where "Other" opens a field to write what is not on it. */
export const SelectOrWrite: React.FC<{
  id: string; label: string; options: string[]; value?: string; onChange: (value: string) => void; md?: number; maxLength?: number;
}> = ({ id, label, options, value = '', onChange, md = 4, maxLength = 60 }) => {
  const { t } = useLang();
  const [writing, setWriting] = useState(false);
  return (
    <Col md={md}>
      <Form.Group className="mb-3">
        <Form.Label htmlFor={id}>{t(label)}</Form.Label>
        <Form.Select id={id} value={writing ? WRITE : value} onChange={(e) => {
          const other = e.target.value === WRITE;
          setWriting(other);
          onChange(other ? '' : e.target.value);
        }}>
          <option value="">{t('Choose')}</option>
          {/* What was written by hand before must not disappear when the form is saved */}
          {!writing && value && !options.includes(value) && <option value={value}>{value}</option>}
          {options.map((x) => <option key={x} value={x}>{t(x)}</option>)}
          <option value={WRITE}>{t('Other')}</option>
        </Form.Select>
        {writing && <Form.Control className="mt-2" autoFocus maxLength={maxLength} aria-label={t(label)} placeholder={t('Write it here')} value={value} onChange={(e) => onChange(e.target.value)} />}
      </Form.Group>
    </Col>
  );
};
