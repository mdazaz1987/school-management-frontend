import React, { useState } from 'react';
import { Badge, Button, Card, Col, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { AlbumForm } from '../components/AlbumForm';
import { Empty, Page } from '../components/Page';
import { SecureImage } from '../components/SecureImage';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LangContext';
import { useLoad } from '../hooks/useLoad';
import { GalleryAlbum, galleryService } from '../services/galleryService';
import { daysUntil, formatDate } from '../utils/format';

const NEW_FOR_DAYS = 7;

/** The state of an album, or that it is new. */
export const AlbumBadge: React.FC<{ album: GalleryAlbum }> = ({ album }) => {
  const { t } = useLang();
  if (!album.sharedAt) {
    return <Badge bg="warning" text="dark">{t(album.sentToOfficeAt ? 'Waiting for the office' : 'Not shared yet')}</Badge>;
  }
  const age = daysUntil(album.sharedAt);
  return age !== null && age > -NEW_FOR_DAYS ? <Badge bg="success">{t('New')}</Badge> : null;
};

export const Gallery: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const { data, loading, error } = useLoad(() => galleryService.list(), [user?.schoolId]);
  const staff = hasRole('ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'TEACHER');
  return (
    <Page
      title={t('nav.photo_gallery')}
      actions={staff && <Button onClick={() => setAdding(true)}><i className="bi bi-plus-lg me-2"></i>{t('New event album')}</Button>}
      error={error}
      loading={loading}
    >
      {!data?.length ? <Empty icon="bi-images">{t('No photos yet')}</Empty> : (
        <Row className="g-4">
          {data.map((album) => (
            <Col key={album.id} sm={6} lg={4} xl={3}>
              <Card as={Link} to={`/gallery/album/${album.id}`} className={`h-100 text-decoration-none ${album.photoCount > 1 ? 'photo-stack' : ''}`}>
                {album.photos[0]
                  ? <SecureImage src={album.photos[0].url} alt="" className="card-img-top" style={{ height: 180, objectFit: 'cover' }} />
                  : <div className="card-img-top bg-light text-muted d-flex align-items-center justify-content-center" style={{ height: 180 }}><i className="bi bi-images fs-1"></i></div>}
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <strong style={{ overflowWrap: 'anywhere' }}>{album.name || t('Other photos')}</strong>
                    <AlbumBadge album={album} />
                  </div>
                  <div className="small text-muted">{formatDate(album.date)} • {t('{count} photos', { count: album.photoCount })}</div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
      {adding && <AlbumForm onHide={() => setAdding(false)} onSaved={(album) => navigate(`/gallery/album/${album.id}`)} />}
    </Page>
  );
};
