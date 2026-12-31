import React, { useState } from 'react';
import { Alert, Button, Form, Modal, Spinner } from 'react-bootstrap';
import { ListTable } from '../../components/ListTable';
import { Section } from '../../components/Fields';
import { Empty, Loading } from '../../components/Page';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LangContext';
import { useLoad } from '../../hooks/useLoad';
import { Backup, backupService } from '../../services/backupService';
import { daysUntil, formatDateTime } from '../../utils/format';
import { useSaver } from './useSaver';

const KINDS = { AUTO: 'Daily', MANUAL: 'Made by hand', BEFORE_RESTORE: 'Before a restore' };
const DOWNLOAD_EVERY_DAYS = 30;

function size(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** The backups of all schools, for the super admin. */
export const BackupSettings: React.FC = () => {
  const { logout } = useAuth();
  const { t } = useLang();
  const saver = useSaver();
  const restorer = useSaver();
  const [chosen, setChosen] = useState<Backup | null>(null);
  const [password, setPassword] = useState('');
  const { data, error, reload } = useLoad(() => backupService.status(), []);
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!data) return <Loading />;

  const newest = data.backups[0];
  const sinceDownload = data.lastDownload ? -(daysUntil(data.lastDownload) ?? 0) : null;
  const run = async (action: () => Promise<any>, done: string) => {
    await saver.run(action, done);
    reload();
  };
  const close = () => {
    setChosen(null);
    setPassword('');
  };

  return (
    <>
      {data.needsAttention ? (
        <Alert variant="danger">
          <strong>{t('The daily backup is not working.')}</strong>{' '}
          {data.lastError ? t(data.lastError) : t('There is no new backup since yesterday.')}
        </Alert>
      ) : newest && (
        <Alert variant="success">
          <i className="bi bi-check-circle me-2"></i>
          {t('Backups are working. The last one is from {time}.', { time: formatDateTime(newest.createdAt) })}
        </Alert>
      )}
      {newest && (sinceDownload === null || sinceDownload >= DOWNLOAD_EVERY_DAYS) && (
        <Alert variant="warning">
          {t('The backups are on the server itself. Download one every month and keep it on your computer, so that you still have it if the server is lost.')}
        </Alert>
      )}
      {saver.error && <Alert variant="danger">{t(saver.error)}</Alert>}
      {saver.message && <Alert variant="success">{saver.message}</Alert>}

      <Section
        title="Backups"
        hint="All schools with their photos and files. Made every night without your help."
        actions={(
          <Button disabled={saver.busy} onClick={() => run(() => backupService.create(), 'The backup is ready.')}>
            {saver.busy ? <Spinner animation="border" size="sm" className="me-2" /> : <i className="bi bi-shield-check me-2"></i>}
            {t('Back up now')}
          </Button>
        )}
      >
        {!newest ? <Empty icon="bi-archive">{t('No backup yet. The first one is made soon.')}</Empty> : (
          <ListTable>
            <thead>
              <tr>
                <th>{t('Date')}</th><th>{t('Kind')}</th><th>{t('Records')}</th><th>{t('Files')}</th><th>{t('Size')}</th><th></th>
              </tr>
            </thead>
            <tbody>
              {data.backups.map((b) => (
                <tr key={b.name}>
                  <td>{formatDateTime(b.createdAt)}</td>
                  <td>{t(KINDS[b.kind])}</td>
                  {b.records == null
                    ? <td colSpan={2} className="text-danger">{t('This file is damaged')}</td>
                    : <><td>{b.records}</td><td>{b.files}</td></>}
                  <td>{size(b.size)}</td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" variant="outline-primary" className="me-2" disabled={saver.busy} onClick={() => run(() => backupService.download(b.name), 'The download has started. Look for the file in your Downloads folder.')}>
                      {t('Download')}
                    </Button>
                    <Button size="sm" variant="outline-danger" disabled={saver.busy || b.records == null} onClick={() => setChosen(b)}>
                      {t('Put back')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </ListTable>
        )}
      </Section>
      <p className="text-muted small">
        {t('Kept are the last {days} days and one backup of each of the last {months} months. A downloaded file holds everybody\'s data: keep it safe and do not pass it on.', { days: data.keepDays, months: data.keepMonths })}
      </p>

      <Modal show={!!chosen} onHide={restorer.busy ? undefined : close} centered>
        <Form onSubmit={async (e) => {
          e.preventDefault();
          if (chosen && await restorer.run(() => backupService.restore(chosen.name, password))) logout();
        }}>
          <Modal.Header closeButton={!restorer.busy}><Modal.Title>{t('Put this backup back?')}</Modal.Title></Modal.Header>
          <Modal.Body>
            <Alert variant="danger">
              {t('The data of ALL schools goes back to {time}. Everything entered after that is taken away.', { time: formatDateTime(chosen?.createdAt) })}
            </Alert>
            <p>{t('What is there now is saved as a backup first, so you can come back to it. Afterwards you sign in again.')}</p>
            {restorer.error && <Alert variant="danger">{t(restorer.error)}</Alert>}
            <Form.Group controlId="restorePassword">
              <Form.Label>{t('Your password')}</Form.Label>
              <Form.Control type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={restorer.busy} onClick={close}>{t('Cancel')}</Button>
            <Button type="submit" variant="danger" disabled={restorer.busy || !password}>
              {restorer.busy && <Spinner animation="border" size="sm" className="me-2" />}
              {t('Put back')}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
};

/** On the dashboard of the super admin, and only when the daily backup needs a look. */
export const BackupWarning: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const { t } = useLang();
  const { data } = useLoad(() => backupService.status(), []);
  if (!data?.needsAttention) return null;
  return (
    <Alert variant="danger" className="d-flex flex-wrap justify-content-between align-items-center gap-2">
      <span><i className="bi bi-exclamation-triangle me-2"></i>{t('The daily backup is not working.')}</span>
      <Button size="sm" variant="danger" onClick={onOpen}>{t('Open backups')}</Button>
    </Alert>
  );
};
