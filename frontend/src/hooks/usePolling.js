import { useCallback, useEffect, useRef, useState } from "react";

export function usePolling(fetcher, intervalMs, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const savedFetcher = useRef(fetcher);
  savedFetcher.current = fetcher;
  const tickRef = useRef(async () => {});

  useEffect(() => {
    let cancelled = false;

    const tick = async () => {
      try {
        const result = await savedFetcher.current();
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err);
      }
    };

    tickRef.current = tick;
    tick();
    const id = setInterval(tick, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const refetch = useCallback(() => tickRef.current(), []);

  return { data, error, refetch };
}
