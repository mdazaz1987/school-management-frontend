import React, { useRef, useState } from 'react';
import { Button, Card, Col, Form, Row } from 'react-bootstrap';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Section } from '../components/Fields';
import { Empty, Page } from '../components/Page';
import { SecureImage } from '../components/SecureImage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { errorText } from '../services/api';
import { GalleryImage, galleryService } from '../services/galleryService';
import { byEvent } from './Gallery';

export const AdminGallery: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLang();
  const fileInput = useRef<HTMLInputElement>(null);
  const [event, setEvent] = useState('');
  const [title, setTitle] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState('');
  const [deleting, setDeleting] = useState<GalleryImage | null>(null);
  const { data, loading, error, setError, reload } = useLoad(() => galleryService.list(), [user?.schoolId]);
  const groups = byEvent(data || []);

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    let done = 0;
    try {
      for (const file of files) {
        setProgress(`${++done} / ${files.length}`);
        await galleryService.create({ file, title: title.trim(), event: event.trim() });
      }
      setTitle('');
      setFiles([]);
      if (fileInput.current) fileInput.current.value = '';
    } catch (err) {
      setError(`${files[done - 1]?.name}: ${errorText(err)}`);
    } finally {
      setProgress('');
      reload();
    }
  };
  const remove = async () => {
    if (!deleting) return;
    setDeleting(null);
    try {
      await galleryService.remove(deleting.id);
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Page title={t('nav.photo_gallery')} error={error} onCloseError={() => setError('')} loading={loading && !data}>
      <Section title="Add photos">
        <Form onSubmit={upload}>
          <Row className="g-3 align-items-end">
            <Col md={3}>
              <Form.Group controlId="event">
                <Form.Label>{t('Event')}</Form.Label>
                <Form.Control list="events" value={event} onChange={(e) => setEvent(e.target.value)} />
                <datalist id="events">{groups.filter(([name]) => name).map(([name]) => <option key={name} value={name} />)}</datalist>
              </Form.Group>
            </Col>
            <Col md={3}><Form.Group controlId="title"><Form.Label>{t('Title')}</Form.Label><Form.Control value={title} onChange={(e) => setTitle(e.target.value)} /></Form.Group></Col>
            <Col md={4}>
              <Form.Group controlId="files">
                <Form.Label>{t('Photos')}</Form.Label>
                <Form.Control ref={fileInput} type="file" multiple required accept="image/png,image/jpeg,image/gif,image/webp" onChange={(e) => setFiles(Array.from((e.target as HTMLInputElement).files || []))} />
              </Form.Group>
            </Col>
            <Col md={2}><Button type="submit" className="w-100" disabled={!!progress || !files.length}>{progress || t('Upload')}</Button></Col>
          </Row>
        </Form>
      </Section>
      {groups.length === 0 && <Empty icon="bi-images">{t('No photos yet')}</Empty>}
      {groups.map(([name, images]) => (
        <Section key={name} title={name || 'Other photos'}>
          <Row className="g-3">
            {images.map((image) => (
              <Col key={image.id} xs={6} md={4} lg={3} xl={2}>
                <Card className="h-100">
                  <SecureImage src={image.url} alt={image.title || name} className="card-img-top" style={{ height: 120, objectFit: 'cover' }} />
                  <Card.Body className="p-2 d-flex justify-content-between align-items-center">
                    <small className="text-truncate">{image.title}</small>
                    <Button size="sm" variant="outline-danger" title={t('Delete')} aria-label={t('Delete')} onClick={() => setDeleting(image)}><i className="bi bi-trash"></i></Button>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Section>
      ))}
      <ConfirmDialog show={!!deleting} title={t('Delete this photo?')} confirm={t('Delete')} onHide={() => setDeleting(null)} onConfirm={remove}>
        {t('This cannot be undone.')}
      </ConfirmDialog>
    </Page>
  );
};
