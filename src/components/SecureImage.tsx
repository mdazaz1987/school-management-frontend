import React, { useEffect, useRef, useState } from 'react';
import apiService from '../services/api';

/**
 * A picture that only signed-in people may load: the browser cannot send the login with a plain <img>.
 * With lazy it is loaded when it comes near the screen.
 */
export const SecureImage: React.FC<React.ImgHTMLAttributes<HTMLImageElement> & { src: string; lazy?: boolean }> = ({ src, alt, lazy, ...rest }) => {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const [wanted, setWanted] = useState(!lazy || !('IntersectionObserver' in window));
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (wanted || !place.current) return;
    const observer = new IntersectionObserver((seen) => seen.some((x) => x.isIntersecting) && setWanted(true), { rootMargin: '300px' });
    observer.observe(place.current);
    return () => observer.disconnect();
  }, [wanted]);

  useEffect(() => {
    if (!wanted) return;
    let current = true;
    let made = '';
    setFailed(false);
    setUrl('');
    if (!src.startsWith('/api/')) {
      setUrl(src);
      return;
    }
    apiService
      .blob(src)
      .then((blob) => {
        if (!current) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [src, wanted]);

  if (failed || !url) {
    return (
      <div ref={place} className="d-flex align-items-center justify-content-center bg-light text-muted" style={{ minHeight: 120, ...rest.style }}>
        <i className={`bi ${failed ? 'bi-exclamation-triangle' : 'bi-image'} fs-2`}></i>
      </div>
    );
  }
  return <img {...rest} src={url} alt={alt} />;
};
