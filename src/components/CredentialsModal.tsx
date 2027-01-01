import React, { useState } from 'react';
import { Alert, Button, Modal, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { copyText } from '../utils/copyText';
import { loginUrl } from './LoginLink';
import { readable } from '../utils/format';

export interface Credential {
  /** Empty for a student who signs in with the admission number only, and a parent with a mobile number only. */
  email?: string | null;
  admissionNumber?: string | null;
  /** Of a parent. */
  mobile?: string | null;
  password?: string;
  role: string;
  name: string;
  emailed?: boolean;
}

/** What the person can type at the sign-in. */
const loginNames = (c: Credential) => [c.admissionNumber, c.mobile, c.email].filter(Boolean) as string[];

/** Shows new logins once: the passwords cannot be read again later. */
export const CredentialsModal: React.FC<{ show: boolean; onHide: () => void; credentials: Credential[] }> = ({ show, onHide, credentials }) => {
  const { t } = useLang();
  const { school } = useSchool();
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);

  const copy = async () => {
    const text = credentials.map((c) => `${c.name} (${t(readable(c.role))})\n${school ? loginUrl(school) : window.location.origin}\n${loginNames(c).join(` ${t('or')} `)}\n${c.password || ''}`).join('\n\n');
    setResult((await copyText(text)) ? 'copied' : 'failed');
  };

  const byNumber = (c: Credential) => !!c.admissionNumber && c.password === c.admissionNumber;

  return (
    <Modal show={show} onHide={onHide} onShow={() => setResult(null)} size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title>{t('New logins')}</Modal.Title></Modal.Header>
      <Modal.Body>
        {credentials.some(byNumber) && <Alert variant="info">{t('The student ID (admission number) is the login and also the first password. The family can change the password at any time.')}</Alert>}
        {!credentials.every(byNumber) && <Alert variant="warning">{t('Write these passwords down or copy them now. They cannot be shown again. Each person chooses their own password when they first sign in.')}</Alert>}
        <Table responsive className="align-middle">
          <thead><tr><th>{t('Name')}</th><th>{t('Role')}</th><th>{t('Signs in with')}</th><th>{t('Password')}</th><th>{t('E-mail sent')}</th></tr></thead>
          <tbody>
            {credentials.map((c) => (
              <tr key={loginNames(c)[0]}>
                <td>{c.name}</td>
                <td>{t(readable(c.role))}</td>
                <td>{loginNames(c).map((n, i) => <div key={n}>{i > 0 && `${t('or')} `}<code>{n}</code></div>)}</td>
                <td>{c.password ? <code className="user-select-all">{c.password}</code> : t('The one you entered')}</td>
                <td>{t(c.emailed ? 'Yes' : 'No')}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Modal.Body>
      <Modal.Footer>
        {result === 'failed' && <small className="text-danger me-auto" role="alert">{t('Not copied. Select the text and copy it yourself.')}</small>}
        <Button variant="outline-primary" onClick={copy}><i className="bi bi-clipboard me-2"></i>{t(result === 'copied' ? 'Copied' : 'Copy all')}</Button>
        <Button onClick={onHide}>{t('Done')}</Button>
      </Modal.Footer>
    </Modal>
  );
};
