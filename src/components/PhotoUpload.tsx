import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { galleryService, PhotoText } from '../services/galleryService';

export const PHOTO_TYPES = 'image/png,image/jpeg,image/gif,image/webp';

/** A photo that is chosen but not sent yet. */
export type NewPhoto = PhotoText & { file: File };

/** Sends photos to an album one after the other; those that fail are given back so they can be tried again. */
export function usePhotoUpload() {
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const upload = async (albumId: string, photos: NewPhoto[]): Promise<NewPhoto[]> => {
    const failed: NewPhoto[] = [];
    let reason = '';
    setError('');
    for (let i = 0; i < photos.length; i++) {
      setProgress(`${i + 1} / ${photos.length}`);
      try {
        await galleryService.addPhoto(albumId, photos[i].file, photos[i]);
      } catch (e) {
        failed.push(photos[i]);
        reason = errorText(e);
      }
    }
    setProgress('');
    if (failed.length) setError(`${failed.map((p) => p.file.name).join(', ')}: ${reason}`);
    return failed;
  };
  return { upload, progress, error };
}

/** The caption and the description of a photo; both may stay empty. */
export const PhotoTextFields: React.FC<{ value: PhotoText; onChange: (part: PhotoText) => void; disabled?: boolean }> = ({ value, onChange, disabled }) => {
  const { t } = useLang();
  const caption = t('Caption (optional)');
  const details = t('Description (optional)');
  return (
    <>
      <Form.Control size="sm" className="mb-2" maxLength={150} aria-label={caption} placeholder={caption} disabled={disabled} value={value.title || ''} onChange={(e) => onChange({ title: e.target.value })} />
      <Form.Control size="sm" as="textarea" rows={2} maxLength={2000} aria-label={details} placeholder={details} disabled={disabled} value={value.details || ''} onChange={(e) => onChange({ details: e.target.value })} />
    </>
  );
};

const Preview: React.FC<{ file: File }> = ({ file }) => {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  return <img src={url || undefined} alt={file.name} loading="lazy" className="rounded bg-light flex-shrink-0" style={{ width: 96, height: 96, objectFit: 'cover' }} />;
};

/** Chooses photos and shows them with a place for a few words about each. */
export const PhotoInput: React.FC<{ photos: NewPhoto[]; onChange: (photos: NewPhoto[]) => void; disabled?: boolean }> = ({ photos, onChange, disabled }) => {
  const { t } = useLang();
  const chooser = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-3">
        <input
          ref={chooser}
          id="photos"
          type="file"
          multiple
          hidden
          accept={PHOTO_TYPES}
          onChange={(e) => {
            onChange([...photos, ...Array.from(e.target.files || []).map((file) => ({ file }))]);
            e.target.value = ''; // so that more can be added, also one that was removed
          }}
        />
        <Button variant="outline-primary" disabled={disabled} onClick={() => chooser.current?.click()}><i className="bi bi-images me-2"></i>{t('Choose photos')}</Button>
        <span className="small text-muted">
          {photos.length ? t('{count} photos', { count: photos.length }) : t('You can choose many photos at once.')}
        </span>
      </div>
      {photos.map((photo, i) => (
        <div key={i} className="d-flex gap-2 border-top pt-3 mt-3" data-testid="new-photo">
          <Preview file={photo.file} />
          <div className="flex-grow-1" style={{ minWidth: 0 }}>
            <PhotoTextFields value={photo} disabled={disabled} onChange={(part) => onChange(photos.map((p, j) => (j === i ? { ...p, ...part } : p)))} />
          </div>
          <Button size="sm" variant="outline-danger" className="align-self-start" title={t('Remove')} aria-label={t('Remove')} disabled={disabled} onClick={() => onChange(photos.filter((_, j) => j !== i))}><i className="bi bi-x-lg"></i></Button>
        </div>
      ))}
    </>
  );
};

/** Adds photos to an album that is there already. */
export const AddPhotosDialog: React.FC<{ albumId: () => Promise<string>; onClose: (albumId?: string) => void }> = ({ albumId, onClose }) => {
  const { t } = useLang();
  const [photos, setPhotos] = useState<NewPhoto[]>([]);
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sending = usePhotoUpload();
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const id = target || (await albumId());
      setTarget(id);
      const failed = await sending.upload(id, photos);
      setPhotos(failed);
      if (!failed.length) onClose(id);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  // Some photos may have arrived although others failed
  const close = () => onClose(target || undefined);
  return (
    <Modal show onHide={busy ? undefined : close} centered scrollable backdrop="static">
      <Modal.Header closeButton={!busy}><Modal.Title>{t('Add photos')}</Modal.Title></Modal.Header>
      <Modal.Body>
        {(error || sending.error) && <Alert variant="danger">{t(error || sending.error)}</Alert>}
        <Form id="add-photos" onSubmit={send}><PhotoInput photos={photos} onChange={setPhotos} disabled={busy} /></Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" disabled={busy} onClick={close}>{t(target ? 'Close' : 'Cancel')}</Button>
        <Button type="submit" form="add-photos" disabled={busy || !photos.length}>{sending.progress || t('Upload')}</Button>
      </Modal.Footer>
    </Modal>
  );
};

/** Changes the caption and the description of a photo in an album. */
export const PhotoTextDialog: React.FC<{ photo: PhotoText & { id: string }; onHide: () => void; onSaved: () => void }> = ({ photo, onHide, onSaved }) => {
  const { t } = useLang();
  const [text, setText] = useState<PhotoText>({ title: photo.title, details: photo.details });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await galleryService.updatePhoto(photo.id, text);
      onSaved();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Modal show onHide={onHide} centered>
      <Form onSubmit={save}>
        <Modal.Header closeButton><Modal.Title>{t('About this photo')}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{t(error)}</Alert>}
          <PhotoTextFields value={text} disabled={busy} onChange={(part) => setText((x) => ({ ...x, ...part }))} />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>{t('Cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('Save')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};
