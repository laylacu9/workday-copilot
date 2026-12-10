import { AlertTriangle, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { Panel } from "@/components/app/panel";

/** Result card for every tool: empty, loading, error and filled states. */
export function OutputPanel({
  title,
  loading,
  loadingLabel,
  error,
  hasResult,
  emptyHint,
  actions,
  children,
}: {
  title: string;
  loading: boolean;
  loadingLabel: string;
  error: string | null;
  hasResult: boolean;
  emptyHint: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Panel aria-label={title} className="animate-fade-up min-w-0 [animation-delay:120ms]">
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold">{title}</h2>
          {hasResult && !loading ? (
            <p className="text-xs text-muted-foreground">
              AI-generated draft. Edit anything before you use it.
            </p>
          ) : null}
        </div>
        {hasResult && !loading ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 flex gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
          <p className="min-w-0">{error}</p>
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-live="polite" className="space-y-3 py-2">
          <p className="flex items-center gap-2 text-sm text-primary">
            <Sparkles className="size-4 animate-pulse" aria-hidden />
            {loadingLabel}
          </p>
          {["w-11/12", "w-full", "w-10/12", "w-full", "w-8/12", "w-9/12"].map((width, index) => (
            <div key={index} className={`animate-shimmer h-4 rounded-md bg-muted ${width}`} />
          ))}
        </div>
      ) : hasResult ? (
        <div className="animate-fade-up space-y-5">{children}</div>
      ) : (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center">
          <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-pink/10 text-pink">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <p className="max-w-xs text-sm text-muted-foreground">{emptyHint}</p>
        </div>
      )}
    </Panel>
  );
}
