import React, { useState } from 'react';
import { Alert, Button, Modal, Table } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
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
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const text = credentials.map((c) => `${c.name} (${t(readable(c.role))})\n${window.location.origin}\n${loginNames(c).join(` ${t('or')} `)}\n${c.password || ''}`).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Without https the browser does not allow it; the text is on the screen to copy by hand
      setCopied(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} onShow={() => setCopied(false)} size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title>{t('New logins')}</Modal.Title></Modal.Header>
      <Modal.Body>
        <Alert variant="warning">{t('Write these passwords down or copy them now. They cannot be shown again. Each person chooses their own password when they first sign in.')}</Alert>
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
        <Button variant="outline-primary" onClick={copy}><i className="bi bi-clipboard me-2"></i>{t(copied ? 'Copied' : 'Copy all')}</Button>
        <Button onClick={onHide}>{t('Done')}</Button>
      </Modal.Footer>
    </Modal>
  );
};
