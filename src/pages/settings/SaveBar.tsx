import React, { ReactNode } from 'react';
import { Alert, Button } from 'react-bootstrap';
import { useLang } from '../../contexts/LangContext';
import { useSaver } from './useSaver';

/** The save button of a settings form with what came of it. */
export const SaveBar: React.FC<{ saver: ReturnType<typeof useSaver>; children?: ReactNode }> = ({ saver, children }) => {
  const { t } = useLang();
  return (
    <div className="mb-4">
      {saver.error && <Alert variant="danger">{saver.error}</Alert>}
      {saver.message && <Alert variant="success">{saver.message}</Alert>}
      <div className="d-flex gap-2">
        <Button type="submit" disabled={saver.busy}>{saver.busy ? t('Saving...') : t('Save')}</Button>
        {children}
      </div>
    </div>
  );
};
