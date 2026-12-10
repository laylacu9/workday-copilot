import { Link, useHydrated } from "@tanstack/react-router";

import { PROVIDER_LABELS, isConfigured, useAiSettings } from "@/lib/ai/settings";
import { cn } from "@/lib/utils";

export function ConnectionBadge() {
  const settings = useAiSettings();
  const hydrated = useHydrated();
  if (!hydrated) return null;
  const ready = isConfigured(settings);

  return (
    <Link
      to="/settings"
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary",
        ready ? "border-primary/30 text-primary" : "border-pink/40 text-pink",
      )}
    >
      <span className={cn("size-1.5 rounded-full", ready ? "bg-primary" : "bg-pink")} />
      <span className="hidden sm:inline">
        {ready ? PROVIDER_LABELS[settings.provider] : "AI not connected"}
      </span>
      <span className="sm:hidden">{ready ? "Connected" : "Connect AI"}</span>
    </Link>
  );
}
