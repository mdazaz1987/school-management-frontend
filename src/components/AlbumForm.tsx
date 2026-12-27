import React, { useState } from 'react';
import { Alert, Button, Form, Modal, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { AlbumDetails, GalleryAlbum, galleryService } from '../services/galleryService';
import { isoDay } from '../utils/format';
import { useFields } from './Fields';
import { NewPhoto, PhotoInput, usePhotoUpload } from './PhotoUpload';

/** Makes an album with its photos, or changes what is written about one. */
export const AlbumForm: React.FC<{ album?: GalleryAlbum; onHide: () => void; onSaved: (album: GalleryAlbum) => void }> = ({ album, onHide, onSaved }) => {
  const { t } = useLang();
  const [form, setForm] = useState<AlbumDetails>({ name: album?.name || '', details: album?.details || '', date: album?.date || isoDay() });
  const [saved, setSaved] = useState<GalleryAlbum | undefined>(album);
  const [chosen, setChosen] = useState<NewPhoto[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const photos = usePhotoUpload();
  const { input } = useFields<AlbumDetails>(form, (part) => setForm((f) => ({ ...f, ...part })));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      // After photos that failed the album is there already: a second try must not make another
      const result = saved ? await galleryService.update(saved.id, form) : await galleryService.create(form);
      setSaved(result);
      const failed = await photos.upload(result.id, chosen);
      setChosen(failed);
      if (!failed.length) onSaved(result);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };
  // Photos may have arrived although others failed: show the album instead of dropping them out of sight
  const close = () => (saved && !album ? onSaved(saved) : onHide());

  return (
    <Modal show onHide={saving ? undefined : close} centered backdrop="static">
      <Form onSubmit={save}>
        <Modal.Header closeButton={!saving}><Modal.Title>{t(album ? 'Edit album' : 'New event album')}</Modal.Title></Modal.Header>
        <Modal.Body>
          {(error || photos.error) && <Alert variant="danger">{t(error || photos.error)}</Alert>}
          <Row>
            {input('name', 'Name of the event', { required: true, maxLength: 100, md: 7 })}
            {input('date', 'Date', { type: 'date', required: true, md: 5 })}
            {input('details', 'About the event', { rows: 3, maxLength: 2000, md: 12 })}
          </Row>
          {!album && <PhotoInput photos={chosen} onChange={setChosen} disabled={saving} />}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={saving} onClick={close}>{t(saved && !album ? 'Close' : 'Cancel')}</Button>
          <Button type="submit" disabled={saving}>{photos.progress || t('Save')}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};
