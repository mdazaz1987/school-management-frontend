import React, { useState } from 'react';
import { Button } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

/** The address of a school's own login page, to give to its people. */
export const LoginLink: React.FC<{ school: { id: string; loginCode?: string } }> = ({ school }) => {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/s/${school.loginCode || school.id}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Not allowed by the browser: the address is there to be selected by hand
    }
  };
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <span className="text-break user-select-all" dir="ltr">{url}</span>
      <Button size="sm" variant="outline-secondary" title={t('Copy')} aria-label={t('Copy')} onClick={copy}>
        <i className={`bi ${copied ? 'bi-check-lg' : 'bi-clipboard'}`}></i>
      </Button>
    </span>
  );
};
