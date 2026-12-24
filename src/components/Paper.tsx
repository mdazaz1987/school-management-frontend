import React, { ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { resolveUrl } from '../services/api';

/** Name, logo, address and phone of the school, as set in Settings. */
export const SchoolHeading: React.FC<{ title?: ReactNode }> = ({ title }) => {
  const { school } = useSchool();
  const a = school?.address;
  return (
    <div className="d-flex align-items-center gap-3 border-bottom pb-3 mb-3">
      {school?.logo && <img src={resolveUrl(school.logo)} alt="" height={64} />}
      <div className="flex-grow-1">
        <h4 className="mb-0">{school?.name}</h4>
        <div className="small text-muted">{[a?.street, a?.city, a?.state, a?.zipCode, a?.country].filter(Boolean).join(', ')}</div>
        <div className="small text-muted">{[school?.contactInfo?.phone, school?.contactInfo?.email, school?.contactInfo?.website].filter(Boolean).join(' • ')}</div>
      </div>
      {title && <h5 className="mb-0 text-uppercase text-end">{title}</h5>}
    </div>
  );
};

/** Where the principal signs, and others next to it. */
export const Signatures: React.FC<{ others?: string[] }> = ({ others = [] }) => {
  const { t } = useLang();
  const { rules } = useSchool();
  return (
    <div className={`d-flex align-items-end mt-5 text-center gap-3 ${others.length ? 'justify-content-between' : 'justify-content-end'}`}>
      {others.map((name) => <div key={name} className="border-top pt-1 px-3">{name}</div>)}
      <div>
        {rules?.principalSignatureUrl && <img src={resolveUrl(rules.principalSignatureUrl)} alt="" height={48} />}
        <div className="border-top pt-1 px-3">{rules?.principalName || t('Principal')}</div>
      </div>
    </div>
  );
};

export const Paper: React.FC<{ title?: ReactNode; signatures?: string[]; children: ReactNode }> = ({ title, signatures = [], children }) => (
  <article className="paper" data-bs-theme="light">
    <SchoolHeading title={title} />
    {children}
    <Signatures others={signatures} />
  </article>
);

/** Prints what is in it as soon as it is shown, without showing it on the screen. */
export const PrintNow: React.FC<{ children: ReactNode; onDone: () => void }> = ({ children, onDone }) => {
  useEffect(() => {
    window.addEventListener('afterprint', onDone);
    // Leaves the browser a moment to load the logo and the signature
    const id = window.setTimeout(() => window.print(), 400);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('afterprint', onDone);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(<div className="print-sheet">{children}</div>, document.body);
};
