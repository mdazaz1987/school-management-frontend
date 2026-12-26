import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';

/** Photographs pages with a camera of the computer, such as a document camera or a webcam. */
export const ScanDialog: React.FC<{ title: string; onPage: (page: File) => void; onHide: () => void }> = ({ title, onPage, onHide }) => {
  const { t } = useLang();
  const video = useRef<HTMLVideoElement>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [camera, setCamera] = useState('');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [taken, setTaken] = useState(0);

  useEffect(() => {
    let current = true;
    let stream: MediaStream | undefined;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    setReady(false);
    setError('');
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 2560 }, height: { ideal: 1920 }, ...(camera ? { deviceId: { exact: camera } } : { facingMode: 'environment' }) },
        });
        if (!current) return stop();
        if (video.current) video.current.srcObject = stream;
        // The names of the cameras are only known once the camera is allowed
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (current) setCameras(devices.filter((d) => d.kind === 'videoinput'));
      } catch {
        if (current) setError('The camera cannot be used. Allow it in the browser, or choose a file.');
      }
    })();
    return () => {
      current = false;
      stop();
    };
  }, [camera]);

  const take = () => {
    const from = video.current;
    if (!from) return;
    const canvas = document.createElement('canvas');
    canvas.width = from.videoWidth;
    canvas.height = from.videoHeight;
    canvas.getContext('2d')?.drawImage(from, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      onPage(new File([blob], 'page.jpg', { type: 'image/jpeg' }));
      setTaken((n) => n + 1);
    }, 'image/jpeg', 0.92);
  };

  return (
    <Modal show onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton><Modal.Title>{title}</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{t(error)}</Alert>}
        {cameras.length > 1 && (
          <Form.Select className="mb-2" aria-label={t('Camera')} value={camera} onChange={(e) => setCamera(e.target.value)}>
            <option value="">{t('Camera')}</option>
            {cameras.map((c, i) => <option key={c.deviceId} value={c.deviceId}>{c.label || `${t('Camera')} ${i + 1}`}</option>)}
          </Form.Select>
        )}
        <video ref={video} autoPlay playsInline muted className="w-100 bg-dark rounded" style={{ maxHeight: '60vh' }} onLoadedMetadata={() => setReady(true)} />
        <div className="text-muted small" aria-live="polite">
          {taken ? t('Pages: {count}', { count: taken }) : t('Hold the page flat and close to the camera, in good light.')}
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>{t(taken ? 'Done' : 'Cancel')}</Button>
        <Button disabled={!ready} onClick={take}><i className="bi bi-camera me-2"></i>{t(taken ? 'Scan the next page' : 'Scan this page')}</Button>
      </Modal.Footer>
    </Modal>
  );
};
