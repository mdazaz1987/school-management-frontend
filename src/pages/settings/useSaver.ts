import { useState } from 'react';
import { useLang } from '../../contexts/LangContext';
import { errorText } from '../../services/api';

/** Runs a save and keeps what to tell the person about it. */
export function useSaver() {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const run = async (action: () => Promise<any>, done = 'Saved.') => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(t(done));
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, message, run };
}
