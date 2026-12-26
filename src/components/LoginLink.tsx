import React, { useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { copyText } from '../utils/copyText';

export const loginUrl = (school: { id: string; loginCode?: string }) => `${window.location.origin}/s/${school.loginCode || school.id}`;

/** The address of a school's own login page, to give to its people. */
export const LoginLink: React.FC<{ school: { id: string; loginCode?: string } }> = ({ school }) => {
  const { t } = useLang();
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);
  const url = loginUrl(school);

  // The tick is only for the last copy: another one may have been made since
  useEffect(() => {
    if (result !== 'copied') return;
    const timer = setTimeout(() => setResult(null), 3000);
    return () => clearTimeout(timer);
  }, [result]);

  const label = t(result === 'copied' ? 'Copied' : 'Copy');
  return (
    <span className="d-inline-flex align-items-center gap-2 flex-wrap">
      <span className="text-break user-select-all" dir="ltr">{url}</span>
      <Button size="sm" variant="outline-secondary" title={label} aria-label={label} onClick={async () => setResult((await copyText(url)) ? 'copied' : 'failed')}>
        <i className={`bi ${result === 'copied' ? 'bi-check-lg' : 'bi-clipboard'}`}></i>
      </Button>
      {result === 'failed' && <small className="text-danger" role="alert">{t('Not copied. Select the text and copy it yourself.')}</small>}
    </span>
  );
};
