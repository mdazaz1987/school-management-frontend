import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Form, Modal, Row } from 'react-bootstrap';
import { ListTable } from '../components/ListTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useFields } from '../components/Fields';
import { Empty, Page } from '../components/Page';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { LoginLink } from '../components/LoginLink';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { schoolService } from '../services/schoolService';
import { Board, School, SchoolLevel } from '../types';
import { BOARDS } from '../utils/boards';
import { SCHOOL_LEVELS } from '../utils/schoolLevels';

export const Schools: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const { selectSchool, reload: reloadSchools } = useSchool();
  const [draft, setDraft] = useState<{ name: string; phone: string; email: string; city: string; level: string; board: string } | null>(null);
  const [formError, setFormError] = useState('');
  const [deleting, setDeleting] = useState<School | null>(null);
  const { data, loading, error, setError, reload } = useLoad(() => schoolService.list(), []);
  const { input, select } = useFields(draft || { name: '', phone: '', email: '', city: '', level: '', board: '' }, (part) => setDraft((d) => d && { ...d, ...part }));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    try {
      await schoolService.create({ name: draft.name.trim(), contactInfo: { phone: draft.phone, email: draft.email }, address: { city: draft.city }, configuration: { board: draft.board as Board } }, draft.level as SchoolLevel);
      setDraft(null);
      reload();
      reloadSchools();
    } catch (err) {
      setFormError(errorText(err));
    }
  };
  const remove = async () => {
    if (!deleting) return;
    setDeleting(null);
    try {
      await schoolService.remove(deleting.id);
      reload();
      reloadSchools();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page
      title={t('Schools')}
      subtitle={t('Each school has its own people, data and settings.')}
      actions={<Button onClick={() => { setFormError(''); setDraft({ name: '', phone: '', email: '', city: '', level: '', board: '' }); }}><i className="bi bi-plus-lg me-2"></i>{t('Add a school')}</Button>}
      error={error}
      onCloseError={() => setError('')}
      loading={loading && !data}
    >
      <Card className="border-0 shadow-sm">
        {!data?.length ? <Empty icon="bi-buildings">{t('No schools yet')}</Empty> : (
          <ListTable>
            <thead><tr><th>{t('Name')}</th><th>{t('Login page')}</th><th>{t('City')}</th><th>{t('Phone')}</th><th></th></tr></thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong> {s.id === user?.schoolId && <Badge bg="success">{t('Open now')}</Badge>}</td>
                  <td><LoginLink school={s} /></td>
                  <td>{s.address?.city || '-'}</td>
                  <td>{s.contactInfo?.phone || '-'}</td>
                  <td className="text-end text-nowrap">
                    {s.id !== user?.schoolId && (
                      <>
                        <Button size="sm" className="me-2" onClick={() => selectSchool(s.id)}>{t('Open')}</Button>
                        <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(s)}><i className="bi bi-trash"></i></Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Card>
      <p className="text-muted small mt-3">{t('Open a school to change its settings and to create its administrator under User accounts.')}</p>
      <Modal show={!!draft} onHide={() => setDraft(null)}>
        <Form onSubmit={create}>
          <Modal.Header closeButton><Modal.Title>{t('Add a school')}</Modal.Title></Modal.Header>
          <Modal.Body>
            {formError && <Alert variant="danger">{formError}</Alert>}
            <Row>
              {input('name', 'School name', { md: 12, required: true })}
              {select('board', 'Board', BOARDS, { md: 12, required: true, empty: 'Choose' })}
              {select('level', 'Level of the school', SCHOOL_LEVELS, { md: 12, required: true, empty: 'Choose', hint: 'Its classes are created with section A and the usual subjects of the board. All of it can be changed later.' })}
              {input('city', 'City', { md: 12 })}
              {input('phone', 'Phone', { type: 'tel' })}
              {input('email', 'Email', { type: 'email' })}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setDraft(null)}>{t('Cancel')}</Button>
            <Button type="submit">{t('Save')}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <ConfirmDialog show={!!deleting} title={t('Delete "{name}"?', { name: deleting?.name || '' })} confirm={t('Delete')} onHide={() => setDeleting(null)} onConfirm={remove}>
        {t('Only a school without people can be deleted. Its empty classes are deleted with it.')}
      </ConfirmDialog>
    </Page>
  );
};
