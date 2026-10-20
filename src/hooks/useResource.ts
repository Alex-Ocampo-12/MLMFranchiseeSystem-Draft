import { useEffect, useState } from "react";
import { useMockData } from "./useMockData";
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const { revision } = useMockData();
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    revision: number;
    retry: number;
    data: T | null;
    error: string | null;
  } | null>(null);
  const loading =
    !result ||
    result.load !== load ||
    result.revision !== revision ||
    result.retry !== retry;
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted)
          setResult({ load, revision, retry, data, error: null });
      })
      .catch((reason) => {
        if (!controller.signal.aborted)
          setResult({
            load,
            revision,
            retry,
            data: null,
            error:
              reason instanceof Error ? reason.message : "Unable to load data.",
          });
      });
    return () => controller.abort();
  }, [load, revision, retry]);
  return {
    data: result?.data ?? null,
    loading,
    error: loading ? null : (result?.error ?? null),
    refresh: () => setRetry((i) => i + 1),
  };
}
