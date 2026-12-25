import React, { useState } from 'react';
import { Form } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { errorText } from '../services/api';
import { galleryService } from '../services/galleryService';

export const PHOTO_TYPES = 'image/png,image/jpeg,image/gif,image/webp';

/** Sends photos to an album one after the other; those that fail are given back so they can be tried again. */
export function usePhotoUpload() {
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const upload = async (albumId: string, files: File[]): Promise<File[]> => {
    const failed: File[] = [];
    let reason = '';
    setError('');
    for (let i = 0; i < files.length; i++) {
      setProgress(`${i + 1} / ${files.length}`);
      try {
        await galleryService.addPhoto(albumId, files[i]);
      } catch (e) {
        failed.push(files[i]);
        reason = errorText(e);
      }
    }
    setProgress('');
    if (failed.length) setError(`${failed.map((f) => f.name).join(', ')}: ${reason}`);
    return failed;
  };
  return { upload, progress, error, setError };
}

export const PhotoInput: React.FC<{ files: File[]; onChange: (files: File[]) => void; disabled?: boolean }> = ({ files, onChange, disabled }) => {
  const { t } = useLang();
  return (
    <Form.Group controlId="photos">
      <Form.Label>{t('Photos')}</Form.Label>
      <Form.Control type="file" multiple accept={PHOTO_TYPES} disabled={disabled} onChange={(e) => onChange(Array.from((e.target as HTMLInputElement).files || []))} />
      <Form.Text className="text-muted">
        {files.length ? t('{count} photos', { count: files.length }) : t('You can choose many photos at once.')}
      </Form.Text>
    </Form.Group>
  );
};
