import React, { ReactNode } from 'react';
import { Card, Col, Form } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

interface FieldOptions {
  type?: string;
  md?: number;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
  placeholder?: string;
  rows?: number;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  list?: string;
  autoComplete?: string;
  onBlur?: () => void;
}

export type Option = string | { value: string; label: string };

/** The fields of a form that is one object. Every label is translated. */
export function useFields<T extends object>(form: T, change: (part: Partial<T>) => void) {
  const { t } = useLang();
  const wrap = (name: keyof T, label: string, o: FieldOptions, control: ReactNode) => (
    <Col md={o.md || 6}>
      <Form.Group className="mb-3" controlId={String(name)}>
        <Form.Label>{t(label)}{o.required && <span className="text-danger"> *</span>}</Form.Label>
        {control}
        {o.hint && <Form.Text className="text-muted">{t(o.hint)}</Form.Text>}
      </Form.Group>
    </Col>
  );
  const input = (name: keyof T, label: string, o: FieldOptions = {}) => {
    const { md, hint, type = 'text', rows, placeholder, ...rest } = o;
    const value = form[name] as any;
    return wrap(name, label, o, (
      <Form.Control
        {...rest}
        {...(rows ? { as: 'textarea' as const, rows } : { type })}
        placeholder={placeholder}
        value={value ?? ''}
        onChange={(e) =>
          change({ [name]: type === 'number' ? (e.target.value === '' ? undefined : Number(e.target.value)) : e.target.value } as Partial<T>)}
      />
    ));
  };
  const select = (name: keyof T, label: string, options: Option[], o: FieldOptions & { empty?: string } = {}) => {
    const list = options.map((x) => (typeof x === 'string' ? { value: x, label: x } : x));
    const value = String(form[name] ?? '');
    return wrap(name, label, o, (
      <Form.Select value={value} required={o.required} disabled={o.disabled} onChange={(e) => change({ [name]: e.target.value } as Partial<T>)}>
        {o.empty !== undefined && <option value="">{t(o.empty)}</option>}
        {/* A value that is no longer offered must not disappear when the form is saved */}
        {value && !list.some((x) => x.value === value) && <option value={value}>{value}</option>}
        {list.map((x) => <option key={x.value} value={x.value}>{t(x.label)}</option>)}
      </Form.Select>
    ));
  };
  const check = (name: keyof T, label: string, hint?: string, md = 12) => (
    <Col md={md}>
      <Form.Group className="mb-3" controlId={String(name)}>
        <Form.Check type="switch" label={t(label)} checked={!!form[name]} onChange={(e) => change({ [name]: e.target.checked } as Partial<T>)} />
        {hint && <Form.Text className="text-muted">{t(hint)}</Form.Text>}
      </Form.Group>
    </Col>
  );
  return { input, select, check };
}

/** Several choices out of a list, with a tick for each. */
export const CheckList: React.FC<{
  id: string;
  label: string;
  options: { value: string; label: string }[];
  selected?: string[];
  onChange: (selected: string[]) => void;
  empty?: string;
}> = ({ id, label, options, selected = [], onChange, empty = 'Nothing to choose from yet' }) => {
  const { t } = useLang();
  return (
    <fieldset className="mb-3">
      <legend className="form-label fs-6 mb-2">{t(label)}</legend>
      <div className="border rounded p-2" style={{ maxHeight: 220, overflowY: 'auto' }}>
        {options.length === 0 && <span className="text-muted">{t(empty)}</span>}
        {options.map((o) => (
          <Form.Check
            key={o.value}
            id={`${id}-${o.value}`}
            label={o.label}
            checked={selected.includes(o.value)}
            onChange={(e) => onChange(e.target.checked ? [...selected, o.value] : selected.filter((x) => x !== o.value))}
          />
        ))}
      </div>
    </fieldset>
  );
};

export const Section: React.FC<{ title: string; hint?: string; actions?: ReactNode; children: ReactNode }> = ({ title, hint, actions, children }) => {
  const { t } = useLang();
  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h5 className="mb-0">{t(title)}</h5>
          {hint && <small className="text-muted">{t(hint)}</small>}
        </div>
        {actions}
      </Card.Header>
      <Card.Body>{children}</Card.Body>
    </Card>
  );
};

/** Names and values, without those that are not filled in. */
export const Facts: React.FC<{ facts: [string, ReactNode][] }> = ({ facts }) => {
  const { t } = useLang();
  const known = facts.filter(([, value]) => value !== undefined && value !== null && value !== '');
  if (!known.length) return <span className="text-muted">{t('Nothing entered yet')}</span>;
  return (
    <dl className="row mb-0">
      {known.map(([name, value]) => (
        <React.Fragment key={name}>
          <dt className="col-sm-5 fw-normal text-muted">{t(name)}</dt>
          <dd className="col-sm-7 mb-1">{value}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
};
