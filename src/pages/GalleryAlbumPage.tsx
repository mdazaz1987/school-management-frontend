import React, { useState } from 'react';
import { Alert, Button, Col, Modal, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { AlbumForm } from '../components/AlbumForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Empty, Page } from '../components/Page';
import { AddPhotosDialog, PhotoTextDialog } from '../components/PhotoUpload';
import { SecureImage } from '../components/SecureImage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { galleryService } from '../services/galleryService';
import { formatDate } from '../utils/format';

export const GalleryAlbumPage: React.FC = () => {
  const { id = '' } = useParams();
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [open, setOpen] = useState<number | null>(null);
  const [dialog, setDialog] = useState<'' | 'edit' | 'share' | 'delete' | 'add' | 'photo' | 'text'>('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');
  const { data: album, loading, error, setError, reload } = useLoad(() => galleryService.get(id), [id, user?.schoolId]);
  const office = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN');
  const photos = album?.photos || [];
  const name = album?.name || (album ? t('Other photos') : '');
  const shown = open === null ? null : photos[open];
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + photos.length) % photos.length));

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setDialog('');
    }
  };
  /** The first change to an old event gives it a new address: go there. */
  const show = (newId: string) => (newId === id ? reload() : navigate(`/gallery/album/${newId}`, { replace: true }));

  /** An old event becomes an album with an address of its own before photos are added. */
  const targetAlbum = async () => {
    if (!album || !id.startsWith('event-')) return id;
    return (await galleryService.update(id, { name, details: album.details, date: album.date })).id;
  };
  const share = () => run(async () => {
    await galleryService.share(id);
    setSuccess(office ? 'The album is shared with the whole school.' : 'The school office has been asked to share this album.');
    reload();
  });
  const remove = () => run(async () => {
    await galleryService.remove(id);
    navigate('/gallery', { replace: true });
  });
  const removePhoto = () => run(async () => {
    if (!shown) return;
    await galleryService.removePhoto(shown.id);
    setOpen(null);
    if (photos.length === 1 && id.startsWith('event-')) navigate('/gallery', { replace: true });
    else reload();
  });

  return (
    <Page
      title={name}
      subtitle={album && [formatDate(album.date), album.createdByName].filter(Boolean).join(' • ')}
      actions={
        <>
          <Button variant="outline-secondary" onClick={() => navigate('/gallery')}>{t('Back')}</Button>
          {album?.editable && (
            <>
              <Button variant="outline-danger" title={t('Delete album')} aria-label={t('Delete album')} disabled={busy} onClick={() => setDialog('delete')}><i className="bi bi-trash"></i></Button>
              <Button variant="outline-primary" title={t('Edit album')} aria-label={t('Edit album')} disabled={busy} onClick={() => setDialog('edit')}><i className="bi bi-pencil"></i></Button>
              <Button disabled={busy} onClick={() => setDialog('add')}><i className="bi bi-upload me-2"></i>{t('Add photos')}</Button>
            </>
          )}
        </>
      }
      error={error}
      onCloseError={() => setError('')}
      success={success}
      onCloseSuccess={() => setSuccess('')}
      loading={loading && !album}
    >
      {album && !album.sharedAt && (
        <Alert variant="warning" className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span>
            {t(album.sentToOfficeAt
              ? (office ? 'A teacher asks you to share this album.' : 'The school office has been asked to share this album.')
              : 'Only you and the school office can see this album.')}
          </span>
          {photos.length > 0 && (office || !album.sentToOfficeAt) && (
            <Button variant="success" disabled={busy} onClick={() => setDialog('share')}>
              <i className="bi bi-share me-2"></i>{t(office ? 'Share with the school' : 'Send to the office')}
            </Button>
          )}
        </Alert>
      )}
      {album?.details && <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{album.details}</p>}
      {album && photos.length === 0 && <Empty icon="bi-images">{t('No photos yet')}</Empty>}
      <Row className="g-3">
        {photos.map((photo, i) => (
          <Col key={photo.id} xs={6} md={4} lg={3}>
            <button type="button" className="btn p-0 border-0 w-100 text-start" onClick={() => setOpen(i)}>
              <SecureImage lazy src={photo.url} alt={photo.title || `${name} ${i + 1}`} className="w-100 rounded" style={{ height: 180, objectFit: 'cover' }} />
              {photo.title && <span className="small d-block text-truncate mt-1">{photo.title}</span>}
            </button>
          </Col>
        ))}
      </Row>
      <Modal show={!!shown && dialog !== 'photo' && dialog !== 'text'} onHide={() => setOpen(null)} size="xl" centered onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}>
        <Modal.Header closeButton><Modal.Title>{shown?.title || name}</Modal.Title></Modal.Header>
        <Modal.Body className="text-center">
          {shown && <SecureImage src={shown.url} alt={shown.title || name} style={{ maxWidth: '100%', maxHeight: '70vh' }} />}
          {shown?.details && <p className="mt-3 mb-0 text-start" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{shown.details}</p>}
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <Button variant="outline-secondary" disabled={photos.length < 2} onClick={() => step(-1)}>{t('Previous')}</Button>
          <span className="text-muted">
            {(open || 0) + 1} / {photos.length}
            {album?.editable && (
              <>
                <Button size="sm" variant="outline-primary" className="ms-3" title={t('About this photo')} aria-label={t('About this photo')} onClick={() => setDialog('text')}><i className="bi bi-pencil"></i></Button>
                <Button size="sm" variant="outline-danger" className="ms-2" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDialog('photo')}><i className="bi bi-trash"></i></Button>
              </>
            )}
          </span>
          <Button variant="outline-secondary" disabled={photos.length < 2} onClick={() => step(1)}>{t('Next')}</Button>
        </Modal.Footer>
      </Modal>
      {dialog === 'edit' && album && <AlbumForm album={album} onHide={() => setDialog('')} onSaved={(a) => { setDialog(''); show(a.id); }} />}
      {dialog === 'add' && <AddPhotosDialog albumId={targetAlbum} onClose={(target) => { setDialog(''); if (target) show(target); }} />}
      {dialog === 'text' && shown && <PhotoTextDialog photo={shown} onHide={() => setDialog('')} onSaved={() => { setDialog(''); reload(); }} />}
      <ConfirmDialog
        show={dialog === 'share'}
        title={t(office ? 'Share with the school?' : 'Send to the office?')}
        confirm={t(office ? 'Share' : 'Send')}
        variant="success"
        busy={busy}
        onHide={() => setDialog('')}
        onConfirm={share}
      >
        {t(office
          ? 'All parents, students and teachers can see the photos and get a notification.'
          : 'The school office looks at the photos and shares them with the whole school.')}
      </ConfirmDialog>
      <ConfirmDialog show={dialog === 'delete'} title={t('Delete this album and all its photos?')} confirm={t('Delete')} busy={busy} onHide={() => setDialog('')} onConfirm={remove}>
        {t('This cannot be undone.')}
      </ConfirmDialog>
      <ConfirmDialog show={dialog === 'photo'} title={t('Delete this photo?')} confirm={t('Delete')} busy={busy} onHide={() => setDialog('')} onConfirm={removePhoto}>
        {t('This cannot be undone.')}
      </ConfirmDialog>
    </Page>
  );
};
