import React, { useState } from 'react';
import { Button } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { saveBlob } from '../utils/format';

/** The server puts a time stamp before the name of a file. */
export const fileLabel = (name: string) => name.replace(/^\d{10,}_/, '');

export const Attachments: React.FC<{ files?: string[] | null; load: (name: string) => Promise<Blob>; empty?: string }> = ({ files, load, empty }) => {
  const { t } = useLang();
  const [error, setError] = useState('');
  if (!files?.length) return empty ? <div className="text-muted">{empty}</div> : null;

  const download = async (name: string) => {
    setError('');
    try {
      saveBlob(await load(name), fileLabel(name));
    } catch (e) {
      setError(errorText(e, t('The file could not be downloaded.')));
    }
  };

  return (
    <>
      <ul className="list-unstyled mb-0">
        {files.map((name) => (
          <li key={name}>
            <Button variant="link" size="sm" className="p-0 text-start" onClick={() => download(name)}>
              <i className="bi bi-paperclip me-1"></i>{fileLabel(name)}
            </Button>
          </li>
        ))}
      </ul>
      {error && <div className="small text-danger">{error}</div>}
    </>
  );
};
