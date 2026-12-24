import React from 'react';
import { createPortal } from 'react-dom';
import { resolveUrl } from '../services/api';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';

interface CertificateProps {
  studentName: string;
  className?: string;
  title: string;
  subject?: string;
  date: string;
  result: string;
}

/** Only on paper: the certificate of a quiz with the name, logo and principal from Settings. */
export const Certificate: React.FC<CertificateProps> = ({ studentName, className, title, subject, date, result }) => {
  const { t } = useLang();
  const { school, rules } = useSchool();
  return createPortal(
    <div className="print-sheet">
      <div className="certificate">
        {school?.logo && <img src={resolveUrl(school.logo)} alt="" height={72} />}
        <h3>{school?.name}</h3>
        <h1 className="my-4">{t('Certificate')}</h1>
        <h2>{studentName}</h2>
        {className && <div>{t('Class')}: {className}</div>}
        <p className="mt-4 mb-1">{[title, subject].filter(Boolean).join(' - ')}</p>
        <p>{date}</p>
        <h3>{result}</h3>
        <div className="d-flex justify-content-end mt-5">
          <div className="text-center" style={{ minWidth: 220 }}>
            {rules?.principalSignatureUrl && <img src={resolveUrl(rules.principalSignatureUrl)} alt="" height={56} />}
            <div className="border-top pt-1">{rules?.principalName || t('Principal')}</div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
