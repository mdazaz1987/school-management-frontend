import { DependencyList, useCallback, useEffect, useRef, useState } from 'react';
import { errorText } from '../services/api';

/** Loads data for a page and keeps what every page needs around it: loading, the error, and loading again. */
export function useLoad<T>(load: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const run = ++latest.current;
    setLoading(true);
    setError('');
    try {
      const result = await load();
      if (run === latest.current) setData(result);
    } catch (e) {
      if (run === latest.current) setError(errorText(e));
    } finally {
      if (run === latest.current) setLoading(false);
    }
    // The caller says what the data depends on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    reload();
    return () => {
      // An answer that arrives after the page changed must not be shown
      // eslint-disable-next-line react-hooks/exhaustive-deps
      latest.current++;
    };
  }, [reload]);

  return { data, setData, loading, error, setError, reload };
}
