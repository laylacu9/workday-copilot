import { AiError } from "./errors";
import {
  type AiSettings,
  type KeyProvider,
  PROVIDER_LABELS,
  getKey,
  getModel,
  getSettings,
  updateSettings,
} from "./settings";

export interface GenerateRequest {
  /** Task-specific role and rules for the model. */
  system: string;
  /** The person's input, wrapped in the task's structure. */
  prompt: string;
}

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";
const OPENAI_BASE = "https://api.openai.com/v1";

async function readErrorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: unknown } };
    const message = body.error?.message;
    return typeof message === "string" ? message : "";
  } catch {
    return "";
  }
}

async function httpError(provider: KeyProvider, response: Response): Promise<AiError> {
  const name = PROVIDER_LABELS[provider];
  const detail = await readErrorDetail(response);
  const suffix = detail ? ` (${name} said: ${detail.slice(0, 220)})` : "";
  switch (response.status) {
    case 400:
      // Gemini reports a bad key as 400.
      if (/api key/i.test(detail)) {
        return new AiError(`Your ${name} API key was rejected. Check it in Settings.`);
      }
      return new AiError(`${name} couldn't process this request.${suffix}`);
    case 401:
    case 403:
      return new AiError(
        `Your ${name} API key was rejected. Check that it is correct and active in Settings.`,
      );
    case 404:
      return new AiError(
        `The selected model isn't available for your ${name} key. Pick another model in Settings.`,
      );
    case 429:
      return new AiError(
        `${name} is limiting requests for your key (rate limit or quota reached). Wait a moment, or check your ${name} plan.`,
      );
    default:
      if (response.status >= 500) {
        return new AiError(`${name} is having trouble right now. Please try again shortly.`);
      }
      return new AiError(`${name} returned an error (${response.status}).${suffix}`);
  }
}

export async function listModels(provider: KeyProvider, apiKey: string): Promise<string[]> {
  if (provider === "gemini") {
    const response = await fetch(`${GEMINI_BASE}/models?pageSize=200`, {
      headers: { "x-goog-api-key": apiKey },
    });
    if (!response.ok) throw await httpError(provider, response);
    const body = (await response.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };
    return (body.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => (m.name ?? "").replace(/^models\//, ""))
      .filter((name) => name.startsWith("gemini") && !/image|tts|audio|live|embedding/.test(name))
      .sort();
  }

  const response = await fetch(`${OPENAI_BASE}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!response.ok) throw await httpError(provider, response);
  const body = (await response.json()) as { data?: { id?: string }[] };
  return (body.data ?? [])
    .map((m) => m.id ?? "")
    .filter(
      (id) =>
        /^(gpt-|o\d|chatgpt)/.test(id) &&
        !/audio|realtime|image|tts|transcribe|embedding|search|instruct|codex|moderation/.test(id),
    )
    .sort();
}

/** Prefers a fast, general-purpose model; falls back to the first one offered. */
export function pickDefaultModel(provider: KeyProvider, models: string[]): string | undefined {
  const preferred =
    provider === "gemini"
      ? [/^gemini-flash-latest$/, /^gemini-[\d.]+-flash$/, /flash/]
      : [/^gpt-[\d.]+-mini$/, /mini/, /^gpt-/];
  for (const pattern of preferred) {
    const match = models.filter((m) => pattern.test(m)).at(-1);
    if (match) return match;
  }
  return models[0];
}

async function resolveModel(provider: KeyProvider, settings: AiSettings): Promise<string> {
  const chosen = getModel(settings, provider).trim();
  if (chosen) return chosen;
  const models = await listModels(provider, getKey(settings, provider).trim());
  const picked = pickDefaultModel(provider, models);
  if (!picked) {
    throw new AiError(
      `No text models are available for your ${PROVIDER_LABELS[provider]} key. Enter a model name in Settings.`,
    );
  }
  updateSettings(provider === "gemini" ? { geminiModel: picked } : { openaiModel: picked });
  return picked;
}

async function generateWithGemini(request: GenerateRequest, apiKey: string, model: string) {
  const response = await fetch(
    `${GEMINI_BASE}/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: "user", parts: [{ text: request.prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    },
  );
  if (!response.ok) throw await httpError("gemini", response);
  const body = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  if (body.promptFeedback?.blockReason) {
    throw new AiError(
      "Google Gemini declined this request because of its safety rules. Try rephrasing your input.",
    );
  }
  return (body.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? "").join("");
}

async function generateWithOpenAi(request: GenerateRequest, apiKey: string, model: string) {
  const response = await fetch(`${OPENAI_BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: request.system },
        { role: "user", content: request.prompt },
      ],
      response_format: { type: "json_object" },
    }),
  });
  if (!response.ok) throw await httpError("openai", response);
  const body = (await response.json()) as {
    choices?: { message?: { content?: string | null; refusal?: string | null } }[];
  };
  const message = body.choices?.[0]?.message;
  if (message?.refusal) {
    throw new AiError("OpenAI declined this request. Try rephrasing your input.");
  }
  return message?.content ?? "";
}

interface ChromeSession {
  prompt(input: string): Promise<string>;
  destroy(): void;
}
interface ChromeLanguageModel {
  availability(): Promise<string>;
  create(options: {
    initialPrompts: { role: "system"; content: string }[];
  }): Promise<ChromeSession>;
}

function getChromeModel(): ChromeLanguageModel | undefined {
  return (globalThis as { LanguageModel?: ChromeLanguageModel }).LanguageModel;
}

export type ChromeAiStatus = "unsupported" | "unavailable" | "downloadable" | "ready";

export async function getChromeAiStatus(): Promise<ChromeAiStatus> {
  const model = getChromeModel();
  if (!model) return "unsupported";
  try {
    const availability = await model.availability();
    if (availability === "available") return "ready";
    if (availability === "downloadable" || availability === "downloading") return "downloadable";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

async function generateWithChrome(request: GenerateRequest) {
  const model = getChromeModel();
  const status = await getChromeAiStatus();
  if (!model || status === "unsupported" || status === "unavailable") {
    throw new AiError(
      "On-device AI isn't available in this browser. Choose Google Gemini or OpenAI in Settings instead.",
    );
  }
  const session = await model.create({
    initialPrompts: [{ role: "system", content: request.system }],
  });
  try {
    return await session.prompt(request.prompt);
  } finally {
    session.destroy();
  }
}

/** Sends one task to the provider the person chose, straight from their browser. */
export async function generateText(request: GenerateRequest): Promise<string> {
  const settings = getSettings();
  let text: string;

  if (settings.provider === "chrome") {
    text = await generateWithChrome(request);
  } else {
    const provider = settings.provider;
    const apiKey = getKey(settings, provider).trim();
    if (!apiKey) {
      throw new AiError(
        `Add your ${PROVIDER_LABELS[provider]} API key in Settings to start generating.`,
      );
    }
    const model = await resolveModel(provider, settings);
    text =
      provider === "gemini"
        ? await generateWithGemini(request, apiKey, model)
        : await generateWithOpenAi(request, apiKey, model);
  }

  if (!text.trim()) {
    throw new AiError("The AI returned an empty answer. Please try again.");
  }
  return text;
}
