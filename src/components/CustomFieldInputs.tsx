import React from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { CustomFieldConfig } from '../types';

const INPUT_TYPES: Record<string, string> = { NUMBER: 'number', DATE: 'date', EMAIL: 'email', PHONE: 'tel' };

/** The extra fields a school added itself. */
export const CustomFieldInputs: React.FC<{
  fields: CustomFieldConfig[];
  values: Record<string, any>;
  onChange: (values: Record<string, any>) => void;
}> = ({ fields, values, onChange }) => {
  const { t } = useLang();
  return (
    <Row>
      {fields.map((f) => {
        const value = values[f.fieldName] ?? f.defaultValue ?? '';
        const set = (v: any) => onChange({ ...values, [f.fieldName]: v });
        const common = { required: f.isRequired, placeholder: f.placeholder || undefined };
        return (
          <Col md={f.fieldType === 'TEXTAREA' ? 12 : 6} key={f.id}>
            <Form.Group className="mb-3" controlId={`custom-${f.fieldName}`}>
              {f.fieldType === 'CHECKBOX' ? (
                <Form.Check label={f.fieldLabel} checked={value === true || value === 'true'} onChange={(e) => set(e.target.checked)} />
              ) : (
                <>
                  <Form.Label>{f.fieldLabel}{f.isRequired && <span className="text-danger"> *</span>}</Form.Label>
                  {f.fieldType === 'DROPDOWN' ? (
                    <Form.Select value={value} required={f.isRequired} onChange={(e) => set(e.target.value)}>
                      <option value="">{t('Choose')}</option>
                      {(f.options || []).map((o) => <option key={o}>{o}</option>)}
                    </Form.Select>
                  ) : f.fieldType === 'TEXTAREA' ? (
                    <Form.Control {...common} as="textarea" rows={3} value={value} maxLength={f.maxLength || undefined} onChange={(e) => set(e.target.value)} />
                  ) : (
                    <Form.Control
                      {...common}
                      type={INPUT_TYPES[f.fieldType] || 'text'}
                      value={value}
                      minLength={f.minLength || undefined}
                      maxLength={f.maxLength || undefined}
                      min={f.minValue ?? undefined}
                      max={f.maxValue ?? undefined}
                      pattern={f.fieldType === 'TEXT' ? f.validationRegex || undefined : undefined}
                      title={f.validationMessage || undefined}
                      onChange={(e) => set(e.target.value)}
                    />
                  )}
                </>
              )}
              {f.helpText && <Form.Text className="text-muted">{f.helpText}</Form.Text>}
            </Form.Group>
          </Col>
        );
      })}
    </Row>
  );
};
