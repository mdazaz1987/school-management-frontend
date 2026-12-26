import React, { ReactNode } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

interface ConfirmDialogProps {
  show: boolean;
  title: ReactNode;
  children?: ReactNode;
  confirm: string;
  variant?: string;
  busy?: boolean;
  onHide: () => void;
  onConfirm: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ show, title, children, confirm, variant = 'danger', busy, onHide, onConfirm }) => {
  const { t } = useLang();
  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton><Modal.Title>{title}</Modal.Title></Modal.Header>
      {children && <Modal.Body>{children}</Modal.Body>}
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
        <Button variant={variant} disabled={busy} onClick={onConfirm}>{confirm}</Button>
      </Modal.Footer>
    </Modal>
  );
};
