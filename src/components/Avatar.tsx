import React, { useEffect, useState } from 'react';
import { resolveUrl } from '../services/api';
import { SecureImage } from './SecureImage';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  size?: number;
  className?: string;
}

/** The photo of a person, or a placeholder. */
export const Avatar: React.FC<AvatarProps> = ({ src, alt = '', size = 24, className }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  // Older records hold only the file name
  const path = !src || /^(https?:|data:|\/)/.test(src) ? src || '' : `/api/profile/photo/${src}`;
  const shape = { className: 'rounded-circle', style: { width: size, height: size, minHeight: 0, objectFit: 'cover' as const } };
  return (
    <span className={`d-inline-flex align-items-center ${className || ''}`}>
      {!path || failed ? (
        <i className="bi bi-person-circle text-secondary" style={{ fontSize: size * 0.9, lineHeight: 1 }} />
      ) : path.startsWith('/api/students/') ? (
        <SecureImage src={path} alt={alt} {...shape} />
      ) : (
        <img src={resolveUrl(path)} alt={alt} {...shape} onError={() => setFailed(true)} />
      )}
    </span>
  );
};
