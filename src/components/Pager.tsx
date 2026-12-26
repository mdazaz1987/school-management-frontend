import React from 'react';
import { Button } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

export const Pager: React.FC<{ page: number; pages: number; onChange: (page: number) => void }> = ({ page, pages, onChange }) => {
  const { t } = useLang();
  if (pages <= 1) return null;
  return (
    <div className="d-flex justify-content-between align-items-center p-3">
      <Button size="sm" variant="outline-secondary" disabled={page === 0} onClick={() => onChange(page - 1)}>{t('Previous')}</Button>
      <span className="text-muted">{t('Page {page} of {pages}', { page: page + 1, pages })}</span>
      <Button size="sm" variant="outline-secondary" disabled={page >= pages - 1} onClick={() => onChange(page + 1)}>{t('Next')}</Button>
    </div>
  );
};
