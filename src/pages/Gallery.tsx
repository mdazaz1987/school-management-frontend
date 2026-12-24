import React from 'react';
import { Card, Col, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Empty, Page } from '../components/Page';
import { SecureImage } from '../components/SecureImage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { GalleryImage, galleryService } from '../services/galleryService';

/** Pictures without an event have this address. */
export const NO_EVENT = '-';

export function byEvent(images: GalleryImage[]): [string, GalleryImage[]][] {
  const events = new Map<string, GalleryImage[]>();
  images.forEach((i) => {
    const name = i.event?.trim() || '';
    events.set(name, [...(events.get(name) || []), i]);
  });
  return Array.from(events.entries());
}

export const Gallery: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const { data, loading, error } = useLoad(() => galleryService.list(), [user?.schoolId]);
  return (
    <Page
      title={t('nav.photo_gallery')}
      actions={hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN') && <Link className="btn btn-primary" to="/admin/gallery">{t('Add photos')}</Link>}
      error={error}
      loading={loading}
    >
      {!data?.length ? <Empty icon="bi-images">{t('No photos yet')}</Empty> : (
        <Row className="g-3">
          {byEvent(data).map(([event, images]) => (
            <Col key={event} sm={6} lg={4} xl={3}>
              <Card as={Link} to={`/gallery/event/${encodeURIComponent(event || NO_EVENT)}`} className="border-0 shadow-sm h-100 text-decoration-none">
                <SecureImage src={images[0].url} alt="" className="card-img-top" style={{ height: 180, objectFit: 'cover' }} />
                <Card.Body><strong>{event || t('Other photos')}</strong><div className="small text-muted">{t('{count} photos', { count: images.length })}</div></Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Page>
  );
};
