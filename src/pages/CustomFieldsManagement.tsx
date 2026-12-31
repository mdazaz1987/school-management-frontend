import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Form, Modal, Row } from 'react-bootstrap';
import { ListTable } from '../components/ListTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useFields } from '../components/Fields';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { customFieldService } from '../services/customFieldService';
import { CustomFieldConfig } from '../types';
import { readable } from '../utils/format';

const TYPES: CustomFieldConfig['fieldType'][] = ['TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'DROPDOWN', 'CHECKBOX', 'EMAIL', 'PHONE'];
const TYPE_LABELS: Record<string, string> = { TEXT: 'Short text', TEXTAREA: 'Long text', DROPDOWN: 'Choice from a list', CHECKBOX: 'Yes or no' };
const typeLabel = (type: string) => TYPE_LABELS[type] || readable(type);

/** The forms that show these fields. */
const ENTITIES = [{ value: 'STUDENT', label: 'Students' }, { value: 'TEACHER', label: 'Teachers' }];

type Draft = Partial<CustomFieldConfig> & { choices?: string };

export const CustomFieldsManagement: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState('');
  const [deleting, setDeleting] = useState<CustomFieldConfig | null>(null);
  const { data, loading, error, setError, reload } = useLoad(() => customFieldService.list(), [user?.schoolId]);
  const fields = data || [];
  const { input, select, check } = useFields(draft || ({} as Draft), (part) => setDraft((d) => d && { ...d, ...part }));

  const edit = (d: Draft) => {
    setFormError('');
    setDraft({ ...d, choices: (d.options || []).join('\n') });
  };
  const run = async (action: () => Promise<any>) => {
    try {
      await action();
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };
  const move = (index: number, by: number) => {
    const order = [...fields];
    const [field] = order.splice(index, 1);
    order.splice(index + by, 0, field);
    run(() => customFieldService.reorder(order.map((f, i) => ({ id: f.id, displayOrder: i }))));
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { choices = '', ...field } = draft;
    const options = field.fieldType === 'DROPDOWN' ? choices.split('\n').map((x) => x.trim()).filter(Boolean) : undefined;
    if (options && !options.length) {
      setFormError(t('Enter at least one choice.'));
      return;
    }
    try {
      // The name under which the answers are kept is made once: a new one would hide what was entered before
      const payload = { ...field, options, fieldName: field.fieldName || `field_${Date.now().toString(36)}` };
      await (field.id ? customFieldService.update(field.id, payload) : customFieldService.create({ ...payload, displayOrder: fields.length }));
      setDraft(null);
      reload();
    } catch (err) {
      setFormError(errorText(err));
    }
  };

  return (
    <Page
      title={t('Own fields')}
      subtitle={t('Extra questions in the forms for students and teachers.')}
      actions={<Button onClick={() => edit({ fieldType: 'TEXT', entityType: 'STUDENT', isRequired: false, isActive: true })}><i className="bi bi-plus-lg me-2"></i>{t('Add a field')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Card className="border-0 shadow-sm">
        {fields.length === 0 ? <Empty icon="bi-ui-checks">{t('No own fields yet')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Name')}</th><th>{t('Form')}</th><th>{t('Type')}</th><th>{t('Status')}</th><th></th></tr></thead>
            <tbody>
              {fields.map((f, i) => (
                <tr key={f.id}>
                  <td>{f.fieldLabel}{f.isRequired && <span className="text-danger"> *</span>}</td>
                  <td>{t(ENTITIES.find((x) => x.value === f.entityType)?.label || readable(f.entityType))}</td>
                  <td>{t(typeLabel(f.fieldType))}</td>
                  <td><Badge bg={f.isActive ? 'success' : 'secondary'}>{t(f.isActive ? 'Active' : 'Inactive')}</Badge></td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="outline-secondary" className="me-1" disabled={i === 0} title={t('Up')} aria-label={t('Up')} onClick={() => move(i, -1)}><i className="bi bi-arrow-up"></i></Button>
                    <Button size="sm" variant="outline-secondary" className="me-2" disabled={i === fields.length - 1} title={t('Down')} aria-label={t('Down')} onClick={() => move(i, 1)}><i className="bi bi-arrow-down"></i></Button>
                    <Button size="sm" variant="outline-secondary" className="me-2" onClick={() => run(() => customFieldService.toggleActive(f.id))}>{t(f.isActive ? 'Deactivate' : 'Activate')}</Button>
                    <Button size="sm" variant="outline-secondary" className="me-2" title={t('Edit')} aria-label={t('Edit')} onClick={() => edit(f)}><i className="bi bi-pencil"></i></Button>
                    <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(f)}><i className="bi bi-trash"></i></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
      <Modal show={!!draft} onHide={() => setDraft(null)}>
        <Form onSubmit={save}>
          <Modal.Header closeButton><Modal.Title>{t(draft?.id ? 'Edit' : 'Add a field')}</Modal.Title></Modal.Header>
          <Modal.Body>
            {formError && <Alert variant="danger">{formError}</Alert>}
            <Row>
              {input('fieldLabel', 'Name', { md: 12, required: true })}
              {select('entityType', 'Form', ENTITIES, { disabled: !!draft?.id })}
              {select('fieldType', 'Type', TYPES.map((x) => ({ value: x, label: typeLabel(x) })))}
              {draft?.fieldType === 'DROPDOWN' && input('choices', 'Choices', { md: 12, rows: 4, required: true, hint: 'One per line' })}
              {draft?.fieldType === 'NUMBER' && <>{input('minValue', 'Smallest', { type: 'number' })}{input('maxValue', 'Largest', { type: 'number' })}</>}
              {input('helpText', 'Help text', { md: 12 })}
              {check('isRequired', 'Must be filled in')}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setDraft(null)}>{t('Cancel')}</Button>
            <Button type="submit">{t('Save')}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <ConfirmDialog
        show={!!deleting}
        title={t('Delete "{name}"?', { name: deleting?.fieldLabel || '' })}
        confirm={t('Delete')}
        onHide={() => setDeleting(null)}
        onConfirm={() => {
          const id = deleting!.id;
          setDeleting(null);
          run(() => customFieldService.remove(id));
        }}
      >
        {t('What was entered in it is no longer shown. To hide it for a while, deactivate it.')}
      </ConfirmDialog>
    </Page>
  );
};
