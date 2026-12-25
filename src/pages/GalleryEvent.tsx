import React, { useState } from 'react';
import { Button, Col, Modal, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { Empty, Page } from '../components/Page';
import { SecureImage } from '../components/SecureImage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { galleryService } from '../services/galleryService';
import { NO_EVENT } from './Gallery';

export const GalleryEvent: React.FC = () => {
  const { slug = NO_EVENT } = useParams();
  const { user } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [open, setOpen] = useState<number | null>(null);
  const event = slug === NO_EVENT ? '' : slug;
  const { data, loading, error } = useLoad(() => galleryService.list(), [user?.schoolId]);
  const images = (data || []).filter((i) => (i.event?.trim() || '') === event);
  const shown = open === null ? null : images[open];
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + images.length) % images.length));

  return (
    <Page
      title={event || t('Other photos')}
      actions={<Button variant="outline-secondary" onClick={() => navigate('/gallery')}>{t('Back')}</Button>}
      error={error}
      loading={loading}
    >
      {images.length === 0 ? <Empty icon="bi-images">{t('No photos yet')}</Empty> : (
        <Row className="g-3">
          {images.map((image, i) => (
            <Col key={image.id} xs={6} md={4} lg={3}>
              <button type="button" className="btn p-0 border-0 w-100 text-start" onClick={() => setOpen(i)}>
                <SecureImage src={image.url} alt={image.title || event} className="w-100 rounded" style={{ height: 180, objectFit: 'cover' }} />
                {image.title && <span className="small">{image.title}</span>}
              </button>
            </Col>
          ))}
        </Row>
      )}
      <Modal show={!!shown} onHide={() => setOpen(null)} size="xl" centered onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}>
        <Modal.Header closeButton><Modal.Title>{shown?.title || event}</Modal.Title></Modal.Header>
        <Modal.Body className="text-center">
          {shown && <SecureImage src={shown.url} alt={shown.title || event} style={{ maxWidth: '100%', maxHeight: '70vh' }} />}
        </Modal.Body>
        {images.length > 1 && (
          <Modal.Footer className="justify-content-between">
            <Button variant="outline-secondary" onClick={() => step(-1)}>{t('Previous')}</Button>
            <span className="text-muted">{(open || 0) + 1} / {images.length}</span>
            <Button variant="outline-secondary" onClick={() => step(1)}>{t('Next')}</Button>
          </Modal.Footer>
        )}
      </Modal>
    </Page>
  );
};
