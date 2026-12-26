import React, { useEffect, useState } from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

/** Asks why something is turned down or let go. */
export const ReasonDialog: React.FC<{ show: boolean; title: string; onHide: () => void; onConfirm: (reason: string) => void; confirm?: string; children?: React.ReactNode }> = ({
  show, title, onHide, onConfirm, confirm, children,
}) => {
  const { t } = useLang();
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (show) setReason('');
  }, [show]);
  return (
    <Modal show={show} onHide={onHide}>
      <Form onSubmit={(e) => { e.preventDefault(); onConfirm(reason.trim()); }}>
        <Modal.Header closeButton><Modal.Title>{title}</Modal.Title></Modal.Header>
        <Modal.Body>
          {children}
          <Form.Group controlId="rejectReason">
            <Form.Label>{t('Reason')}</Form.Label>
            <Form.Control as="textarea" rows={3} required autoFocus value={reason} onChange={(e) => setReason(e.target.value)} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" variant="danger" disabled={!reason.trim()}>{confirm || t('Reject')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};
