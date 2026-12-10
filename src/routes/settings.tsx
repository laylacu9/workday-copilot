import { createFileRoute } from "@tanstack/react-router";
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Settings,
  Trash2,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { Field } from "@/components/app/field";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  type ChromeAiStatus,
  getChromeAiStatus,
  listModels,
  pickDefaultModel,
} from "@/lib/ai/client";
import { toFriendlyMessage } from "@/lib/ai/errors";
import {
  type KeyProvider,
  PROVIDERS,
  PROVIDER_LABELS,
  type Provider,
  getKey,
  getModel,
  updateSettings,
  useAiSettings,
} from "@/lib/ai/settings";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () =>
    pageHead(
      "AI Settings",
      "Choose your AI provider and add your own API key. It is kept in your browser only.",
    ),
  component: SettingsPage,
});

const PROVIDER_INFO: Record<Provider, { blurb: string; keyUrl?: string; keyHint?: string }> = {
  gemini: {
    blurb: "Uses your Google AI Studio key. A free tier is available.",
    keyUrl: "https://aistudio.google.com/apikey",
    keyHint: "Create a key in Google AI Studio",
  },
  openai: {
    blurb: "Uses your OpenAI API key and your OpenAI billing.",
    keyUrl: "https://platform.openai.com/api-keys",
    keyHint: "Create a key in the OpenAI dashboard",
  },
  chrome: {
    blurb:
      "Runs on your device with Chrome's built-in model. No key, nothing leaves your computer.",
  },
};

const CHROME_STATUS_TEXT: Record<ChromeAiStatus, string> = {
  ready: "Available in this browser and ready to use.",
  downloadable: "Supported here. Chrome will download the model the first time you generate.",
  unavailable: "This device or browser can't run the on-device model.",
  unsupported:
    "Not supported in this browser. Use a recent desktop Chrome, or pick another option.",
};

function KeyForm({ provider }: { provider: KeyProvider }) {
  const settings = useAiSettings();
  const savedKey = getKey(settings, provider);
  const savedModel = getModel(settings, provider);
  const info = PROVIDER_INFO[provider];
  const name = PROVIDER_LABELS[provider];
  const listId = useId();

  const [keyInput, setKeyInput] = useState(savedKey);
  const [showKey, setShowKey] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // A saved key is only readable in the browser, so it arrives after the page starts.
  useEffect(() => {
    setKeyInput(savedKey);
  }, [savedKey]);

  const setKey = (value: string) =>
    updateSettings(provider === "gemini" ? { geminiKey: value } : { openaiKey: value });
  const setModel = (value: string) =>
    updateSettings(provider === "gemini" ? { geminiModel: value } : { openaiModel: value });

  const onSave = async () => {
    const key = keyInput.trim();
    if (!key) {
      setMessage({ ok: false, text: `Paste your ${name} API key first.` });
      return;
    }
    if (/\s/.test(key) || key.length < 20) {
      setMessage({
        ok: false,
        text: "That doesn't look like a complete API key. Check for missing characters or spaces.",
      });
      return;
    }
    setChecking(true);
    setMessage(null);
    try {
      const available = await listModels(provider, key);
      setKey(key);
      setModels(available);
      if (!savedModel || !available.includes(savedModel)) {
        setModel(pickDefaultModel(provider, available) ?? "");
      }
      setMessage({ ok: true, text: `Connected. ${available.length} models available.` });
      toast.success(`${name} connected`);
    } catch (caught) {
      setMessage({ ok: false, text: toFriendlyMessage(caught) });
    } finally {
      setChecking(false);
    }
  };

  const onRemove = () => {
    setKey("");
    setModel("");
    setKeyInput("");
    setModels([]);
    setMessage(null);
    toast.success("API key removed from this browser");
  };

  return (
    <div className="space-y-5">
      <Field
        label={`${name} API key`}
        htmlFor={`${provider}-key`}
        error={message && !message.ok ? message.text : null}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input
            id={`${provider}-key`}
            type={showKey ? "text" : "password"}
            value={keyInput}
            onChange={(e) => {
              setKeyInput(e.target.value);
              setMessage(null);
            }}
            autoComplete="off"
            spellCheck={false}
            placeholder="Paste your key"
            className="rounded-xl bg-surface font-mono"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="rounded-xl"
            aria-label={showKey ? "Hide key" : "Show key"}
            onClick={() => setShowKey((v) => !v)}
          >
            {showKey ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      </Field>
      {info.keyUrl ? (
        <a
          href={info.keyUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-block text-sm text-primary underline-offset-4 hover:underline"
        >
          {info.keyHint}
        </a>
      ) : null}

      {message?.ok ? (
        <p role="status" className="flex items-center gap-2 text-sm text-primary">
          <CheckCircle2 className="size-4" aria-hidden /> {message.text}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={onSave}
          disabled={checking}
          className="rounded-xl font-semibold"
        >
          {checking ? <Loader2 className="animate-spin" /> : <KeyRound />}
          {checking ? "Checking…" : "Save & test key"}
        </Button>
        {savedKey ? (
          <Button
            type="button"
            variant="ghost"
            onClick={onRemove}
            className="rounded-xl text-muted-foreground hover:text-destructive"
          >
            <Trash2 /> Remove key
          </Button>
        ) : null}
      </div>

      <Field
        label="Model"
        htmlFor={`${provider}-model`}
        optional
        hint="Leave empty to pick a fast general-purpose model automatically. Test your key to see suggestions."
      >
        <Input
          id={`${provider}-model`}
          list={listId}
          value={savedModel}
          onChange={(e) => setModel(e.target.value.trim())}
          placeholder="Automatic"
          spellCheck={false}
          className="rounded-xl bg-surface font-mono"
        />
        <datalist id={listId}>
          {models.map((model) => (
            <option key={model} value={model} />
          ))}
        </datalist>
      </Field>

      <label className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl border bg-surface p-4">
        <span className="min-w-0">
          <span className="block text-sm font-medium">Remember on this device</span>
          <span className="block text-xs text-muted-foreground">
            Off: your key is forgotten when you close this tab. On: it is kept in this browser until
            you remove it. Leave off on shared computers.
          </span>
        </span>
        <Switch
          checked={settings.remember}
          onCheckedChange={(remember) => updateSettings({ remember })}
          aria-label="Remember on this device"
        />
      </label>
    </div>
  );
}

function SettingsPage() {
  const settings = useAiSettings();
  const [chromeStatus, setChromeStatus] = useState<ChromeAiStatus | null>(null);

  useEffect(() => {
    void getChromeAiStatus().then(setChromeStatus);
  }, []);

  return (
    <>
      <PageHeader
        icon={Settings}
        title="AI Settings"
        description="Choose which AI powers the tools. You bring your own key, and it never leaves your browser except to reach the provider you pick."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel className="animate-fade-up min-w-0 space-y-6">
          <div>
            <h2 className="mb-3 text-lg font-semibold">AI provider</h2>
            <div role="radiogroup" aria-label="AI provider" className="grid gap-3 sm:grid-cols-3">
              {PROVIDERS.map((provider) => {
                const selected = settings.provider === provider;
                return (
                  <button
                    key={provider}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => updateSettings({ provider })}
                    className={cn(
                      "cursor-pointer rounded-xl border p-4 text-left transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                      selected
                        ? "border-primary bg-primary/10 shadow-glow"
                        : "bg-surface hover:border-primary/40",
                    )}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {provider === "chrome" ? (
                        <Cpu className="size-4" aria-hidden />
                      ) : (
                        <KeyRound className="size-4" aria-hidden />
                      )}
                      {PROVIDER_LABELS[provider]}
                    </span>
                    <span className="mt-1.5 block text-xs leading-relaxed text-muted-foreground">
                      {PROVIDER_INFO[provider].blurb}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {settings.provider === "chrome" ? (
            <div className="rounded-xl border bg-surface p-4 text-sm">
              <p className="font-medium">On-device AI status</p>
              <p className="mt-1 text-muted-foreground">
                {chromeStatus ? CHROME_STATUS_TEXT[chromeStatus] : "Checking this browser…"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                The on-device model is smaller than cloud models, so results can be less polished,
                especially for long notes and weekly plans.
              </p>
            </div>
          ) : (
            <KeyForm key={settings.provider} provider={settings.provider} />
          )}
        </Panel>

        <Panel className="animate-fade-up min-w-0 [animation-delay:120ms]">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <Lock className="size-4 text-pink" aria-hidden /> How your key is handled
          </h2>
          <ul className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li>
              Your key is stored only in this browser. This app has no server, account or database.
            </li>
            <li>
              It is sent directly, over an encrypted connection, to the provider you choose and
              nowhere else.
            </li>
            <li>
              By default it is forgotten when you close the tab. You can remove it at any time.
            </li>
            <li>
              The text you enter into the tools is sent to that provider to generate your result,
              under their terms and pricing.
            </li>
            <li>
              Use a key with a spending limit, and never use this on a computer you don't trust.
            </li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
