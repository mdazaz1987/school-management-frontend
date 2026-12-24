import React, { useEffect, useState } from 'react';
import apiService from '../services/api';

/** A picture that only signed-in people may load: the browser cannot send the login with a plain <img>. */
export const SecureImage: React.FC<React.ImgHTMLAttributes<HTMLImageElement> & { src: string }> = ({ src, alt, ...rest }) => {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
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
  }, [src]);

  if (failed || !url) {
    return (
      <div className="d-flex align-items-center justify-content-center bg-light text-muted" style={{ minHeight: 120, ...rest.style }}>
        <i className={`bi ${failed ? 'bi-exclamation-triangle' : 'bi-image'} fs-2`}></i>
      </div>
    );
  }
  return <img {...rest} src={url} alt={alt} />;
};
