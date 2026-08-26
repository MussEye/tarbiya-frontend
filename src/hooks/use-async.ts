import { useCallback, useEffect, useState } from 'react';

interface UseAsyncState<T> {
  data: T | null;
  error: unknown;
  loading: boolean;
  reload: () => void;
}

/** Minimal fetch-on-mount + manual-reload hook — deliberately not a
 * caching/query library (react-query et al.): this app's data needs are a
 * handful of one-shot GETs, not a shared cache across many screens. */
export function useAsync<T>(fn: () => Promise<T>, deps: readonly unknown[] = []): UseAsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    // This is the standard "fetch on mount/dep-change" shape (see e.g.
    // react.dev's own "Fetching data" effect example) — resetting
    // loading/error synchronously at the start of the effect, before the
    // async fn() settles, is the point, not an accidental cascading
    // render; there is no state this could meaningfully be derived from
    // instead.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    fn()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, ...deps]);

  return { data, error, loading, reload };
}
