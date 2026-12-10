import { useCallback, useRef, useState } from "react";

import { toFriendlyMessage } from "@/lib/ai/errors";

/** Runs one AI task and tracks its loading, error and (editable) result state. */
export function useAiTask<TInput, TResult>(task: (input: TInput) => Promise<TResult>) {
  const [result, setResult] = useState<TResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runId = useRef(0);

  const run = useCallback(
    async (input: TInput) => {
      const id = ++runId.current;
      setLoading(true);
      setError(null);
      try {
        const value = await task(input);
        if (id === runId.current) setResult(value);
      } catch (caught) {
        if (id === runId.current) setError(toFriendlyMessage(caught));
      } finally {
        if (id === runId.current) setLoading(false);
      }
    },
    [task],
  );

  return { result, setResult, loading, error, run };
}
