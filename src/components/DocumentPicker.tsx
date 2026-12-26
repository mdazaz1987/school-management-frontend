import React, { useEffect, useRef, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { isPdf, NewDocument } from '../services/studentDocumentService';
import { askedCopies, isNeeded } from '../utils/admissionPapers';
import { ScanDialog } from './ScanDialog';

const OTHER = 'Other';

/** Phones and tablets open their own camera app, which takes the sharpest picture. */
const hasCameraApp = () => window.matchMedia?.('(pointer: coarse)').matches;
const canScan = () => hasCameraApp() || !!navigator.mediaDevices?.getUserMedia;

const PagePicture: React.FC<{ file: File; label: string }> = ({ file, label }) => {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" title={label}>
      <img src={url} alt={label} className="border rounded" style={{ height: 88, width: 66, objectFit: 'cover' }} />
    </a>
  ) : null;
};

/** Scans or chooses the documents of a student. Nothing is sent here: the page around it does that. */
export const DocumentPicker: React.FC<{ documents: NewDocument[]; onChange: React.Dispatch<React.SetStateAction<NewDocument[]>>; disabled?: boolean; previousSchool?: string }> = ({ documents, onChange, disabled, previousSchool }) => {
  const { t } = useLang();
  const { rules } = useSchool();
  const [kind, setKind] = useState('');
  const [otherName, setOtherName] = useState('');
  const [scanning, setScanning] = useState<{ id: number; name: string } | null>(null);
  const nextId = useRef(1);
  const target = useRef({ id: 0, name: '' });
  const camera = useRef<HTMLInputElement>(null);
  const chooser = useRef<HTMLInputElement>(null);
  const name = kind === OTHER ? otherName.trim() : kind;

  const addPages = (id: number, title: string, pages: File[]) =>
    onChange((list) =>
      list.some((d) => d.id === id)
        ? list.map((d) => (d.id === id ? { ...d, files: [...d.files, ...pages] } : d))
        : [...list, { id, name: title, files: pages }]);
  const added = () => {
    setKind('');
    setOtherName('');
  };

  const scan = (to: { id: number; name: string }) => {
    target.current = to;
    if (hasCameraApp()) camera.current?.click();
    else setScanning(to);
  };
  const fromCamera = (e: React.ChangeEvent<HTMLInputElement>) => {
    const pages = Array.from(e.target.files || []);
    e.target.value = ''; // so that the same file can be chosen again
    if (!pages.length) return;
    addPages(target.current.id, target.current.name, pages);
    added();
  };
  const fromFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    // Pictures chosen together are the pages of one document; a PDF is a document of its own
    const pictures = files.filter((f) => !isPdf(f));
    if (pictures.length) addPages(nextId.current++, name, pictures);
    files.filter(isPdf).forEach((f) => addPages(nextId.current++, name, [f]));
    added();
  };
  const removePage = (id: number, page: number) =>
    onChange((list) => list.map((d) => (d.id === id ? { ...d, files: d.files.filter((_, i) => i !== page) } : d)).filter((d) => d.files.length));

  return (
    <>
      <Row className="g-2 align-items-end">
        <Col md={5}>
          <Form.Group controlId="documentKind">
            <Form.Label>{t('Which document?')}</Form.Label>
            <Form.Select value={kind} disabled={disabled} onChange={(e) => setKind(e.target.value)}>
              <option value="">{t('Choose')}</option>
              {askedCopies(rules).map((p) => <option key={p.name} value={p.name}>{t(p.name)}{isNeeded(p, 'copy', previousSchool) ? ' *' : ''}</option>)}
              <option value={OTHER}>{t(OTHER)}</option>
            </Form.Select>
          </Form.Group>
        </Col>
        {kind === OTHER && (
          <Col md={3}>
            <Form.Group controlId="documentName">
              <Form.Label>{t('Name of the document')}</Form.Label>
              <Form.Control value={otherName} maxLength={100} disabled={disabled} onChange={(e) => setOtherName(e.target.value)} />
            </Form.Group>
          </Col>
        )}
        <Col md="auto" className="d-flex gap-2">
          {canScan() && (
            <Button disabled={disabled || !name} onClick={() => scan({ id: nextId.current++, name })}><i className="bi bi-camera me-2"></i>{t('Scan')}</Button>
          )}
          <Button variant="outline-primary" disabled={disabled || !name} onClick={() => chooser.current?.click()}><i className="bi bi-upload me-2"></i>{t('Choose a file')}</Button>
        </Col>
      </Row>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={fromCamera} data-testid="document-camera" />
      <input ref={chooser} type="file" accept="application/pdf,image/png,image/jpeg,image/webp" multiple hidden onChange={fromFiles} data-testid="document-files" />

      {documents.map((d) => {
        const pdf = isPdf(d.files[0]);
        return (
          <div key={d.id} className="border rounded p-2 mt-3">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <strong>{t(d.name)}</strong>
              <div className="d-flex gap-2">
                {!pdf && canScan() && <Button size="sm" variant="outline-primary" disabled={disabled} onClick={() => scan(d)}><i className="bi bi-plus-lg me-1"></i>{t('Scan another page')}</Button>}
                <Button size="sm" variant="outline-danger" disabled={disabled} aria-label={`${t('Remove')} ${t(d.name)}`} onClick={() => onChange((list) => list.filter((x) => x.id !== d.id))}><i className="bi bi-trash"></i></Button>
              </div>
            </div>
            {pdf ? (
              <div className="text-muted small text-break"><i className="bi bi-file-earmark-pdf me-1"></i>{d.files[0].name}</div>
            ) : (
              <div className="d-flex flex-wrap gap-2 mt-2">
                {d.files.map((file, i) => (
                  <div key={i} className="text-center">
                    <PagePicture file={file} label={`${t(d.name)} ${i + 1}`} />
                    <div className="small">{i + 1}<Button variant="link" size="sm" className="p-0 ms-1 text-danger" disabled={disabled} aria-label={`${t('Remove')} ${t(d.name)} ${i + 1}`} onClick={() => removePage(d.id, i)}><i className="bi bi-x-lg"></i></Button></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {scanning && <ScanDialog title={t(scanning.name)} onPage={(page) => { addPages(scanning.id, scanning.name, [page]); added(); }} onHide={() => setScanning(null)} />}
    </>
  );
};
