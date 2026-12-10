import { Link, useHydrated } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { isConfigured, useAiSettings } from "@/lib/ai/settings";

/** Prompts for an AI connection on tool pages until one is set up. */
export function AiSetupNotice() {
  const settings = useAiSettings();
  const hydrated = useHydrated();
  if (!hydrated || isConfigured(settings)) return null;

  return (
    <div className="animate-fade-up mb-6 grid grid-cols-[minmax(0,1fr)] items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="flex min-w-0 gap-3">
        <KeyRound className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <p className="min-w-0 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">Connect an AI model to generate. </span>
          Add your own Google Gemini or OpenAI key. It stays in your browser.
        </p>
      </div>
      <Button asChild size="sm" className="rounded-lg">
        <Link to="/settings">Open AI Settings</Link>
      </Button>
    </div>
  );
}
