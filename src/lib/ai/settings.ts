import { useSyncExternalStore } from "react";
import { z } from "zod";

export const PROVIDERS = ["gemini", "openai", "chrome"] as const;
export type Provider = (typeof PROVIDERS)[number];
export type KeyProvider = Exclude<Provider, "chrome">;

const settingsSchema = z.object({
  provider: z.enum(PROVIDERS).catch("gemini"),
  geminiKey: z.string().catch(""),
  openaiKey: z.string().catch(""),
  geminiModel: z.string().catch(""),
  openaiModel: z.string().catch(""),
  remember: z.boolean().catch(false),
});

export type AiSettings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: AiSettings = {
  provider: "gemini",
  geminiKey: "",
  openaiKey: "",
  geminiModel: "",
  openaiModel: "",
  remember: false,
};

const STORAGE_KEY = "awpa.ai-settings.v1";

let cached: AiSettings | null = null;
const listeners = new Set<() => void>();

function read(): AiSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = settingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function write(settings: AiSettings) {
  try {
    const value = JSON.stringify(settings);
    // Keys stay in this tab only unless the person opts in to remembering them.
    if (settings.remember) {
      localStorage.setItem(STORAGE_KEY, value);
      sessionStorage.removeItem(STORAGE_KEY);
    } else {
      sessionStorage.setItem(STORAGE_KEY, value);
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage can be blocked (private mode); settings then live in memory for this visit.
  }
}

export function getSettings(): AiSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  cached ??= read();
  return cached;
}

export function updateSettings(patch: Partial<AiSettings>) {
  cached = { ...getSettings(), ...patch };
  write(cached);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAiSettings(): AiSettings {
  return useSyncExternalStore(subscribe, getSettings, () => DEFAULT_SETTINGS);
}

export function getKey(settings: AiSettings, provider: KeyProvider): string {
  return provider === "gemini" ? settings.geminiKey : settings.openaiKey;
}

export function getModel(settings: AiSettings, provider: KeyProvider): string {
  return provider === "gemini" ? settings.geminiModel : settings.openaiModel;
}

export function isConfigured(settings: AiSettings): boolean {
  if (settings.provider === "chrome") return true;
  return getKey(settings, settings.provider).trim().length > 0;
}

export const PROVIDER_LABELS: Record<Provider, string> = {
  gemini: "Google Gemini",
  openai: "OpenAI",
  chrome: "On-device AI (Chrome)",
};
