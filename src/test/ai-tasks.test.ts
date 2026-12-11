import { afterEach, describe, expect, it, vi } from "vitest";

import { extractJson } from "@/lib/ai/parse";
import { generateText, pickDefaultModel, pickFallbackModels } from "@/lib/ai/client";
import { updateSettings } from "@/lib/ai/settings";
import {
  type PlannerInput,
  buildEmailRequest,
  buildPlannerRequest,
  validateEmailInput,
  validateMeetingInput,
  validatePlannerInput,
  validateTask,
} from "@/lib/ai/tasks";

const baseEmail = { recipient: "", sender: "", tone: "Formal", length: "Medium" } as const;
const basePlan: PlannerInput = {
  tasks: [
    { id: "1", title: "Budget report", priority: "High", deadline: "2026-12-14", hours: "3" },
  ],
  planType: "Daily",
  startDate: "2026-12-11",
  dayStart: "09:00",
  dayEnd: "17:30",
  notes: "",
};

describe("extractJson", () => {
  it("reads JSON wrapped in a code fence or surrounding prose", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Here you go: {"a":{"b":2}} Thanks')).toEqual({ a: { b: 2 } });
  });

  it("rejects replies with no JSON", () => {
    expect(() => extractJson("Sorry, I can't help.")).toThrow(/unexpected format/);
  });
});

describe("input validation", () => {
  it("requires email instructions with enough detail", () => {
    expect(validateEmailInput({ ...baseEmail, instructions: "  " })).toMatch(
      /what the email should say/,
    );
    expect(validateEmailInput({ ...baseEmail, instructions: "Say hi" })).toMatch(/more detail/);
    expect(
      validateEmailInput({ ...baseEmail, instructions: "Ask Sam to move the review to Monday" }),
    ).toBeNull();
  });

  it("requires meeting notes of a useful length", () => {
    expect(validateMeetingInput({ title: "", notes: "" })).toMatch(/Paste your meeting notes/);
    expect(validateMeetingInput({ title: "", notes: "short" })).toMatch(/very short/);
    expect(validateMeetingInput({ title: "", notes: "x".repeat(12001) })).toMatch(/too long/);
  });

  it("requires a named task, positive hours, and a working day that ends after it starts", () => {
    expect(validateTask({ title: " ", hours: "" })).toMatch(/name/);
    expect(validateTask({ title: "Report", hours: "0" })).toMatch(/more than 0/);
    expect(validateTask({ title: "Report", hours: "" })).toBeNull();
    expect(validatePlannerInput({ ...basePlan, tasks: [] })).toMatch(/at least one task/);
    expect(validatePlannerInput({ ...basePlan, dayEnd: "08:00" })).toMatch(/end after it starts/);
    expect(validatePlannerInput(basePlan)).toBeNull();
  });
});

describe("prompts are built from the person's input", () => {
  it("puts the chosen tone and the brief into the email request", () => {
    const request = buildEmailRequest({
      ...baseEmail,
      tone: "Persuasive",
      instructions: "Ask Priya to approve the Lisbon offsite budget",
    });
    expect(request.prompt).toContain("Persuasive");
    expect(request.prompt).toContain("Ask Priya to approve the Lisbon offsite budget");
  });

  it("lists every task with its priority and deadline in the planner request", () => {
    const request = buildPlannerRequest({ ...basePlan, planType: "Weekly" });
    expect(request.prompt).toContain("Budget report | priority: High | deadline: 2026-12-14");
    expect(request.prompt).toContain("Weekly");
  });
});

describe("pickDefaultModel", () => {
  it("prefers a fast general-purpose model and falls back to the first", () => {
    expect(pickDefaultModel("gemini", ["gemini-2.5-flash", "gemini-2.5-pro"])).toBe(
      "gemini-2.5-flash",
    );
    expect(pickDefaultModel("openai", ["gpt-5", "gpt-5-mini"])).toBe("gpt-5-mini");
    expect(pickDefaultModel("gemini", ["gemini-x"])).toBe("gemini-x");
  });
});

describe("an overloaded Gemini model", () => {
  const overloaded = () =>
    new Response(
      JSON.stringify({
        error: { code: 503, message: "This model is currently experiencing high demand." },
      }),
      { status: 503 },
    );
  const answer = () =>
    new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }),
    );
  const request = { system: "s", prompt: "p" };

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function setup(respond: (url: string, call: number) => Response) {
    vi.useFakeTimers();
    updateSettings({ provider: "gemini", geminiKey: "k", geminiModel: "gemini-flash-latest" });
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        urls.push(url);
        return respond(url, urls.length);
      }),
    );
    return urls;
  }

  it("is retried and the answer is returned once it recovers", async () => {
    const urls = setup((_url, call) => (call < 3 ? overloaded() : answer()));
    const result = generateText(request);
    await vi.runAllTimersAsync();
    await expect(result).resolves.toBe('{"ok":true}');
    expect(urls).toHaveLength(3);
  });

  it("falls back to another fast model when it stays overloaded", async () => {
    const urls = setup((url) => {
      if (url.includes("/models?")) {
        return new Response(
          JSON.stringify({
            models: ["gemini-flash-latest", "gemini-2.5-flash", "gemini-2.5-pro"].map((name) => ({
              name: `models/${name}`,
              supportedGenerationMethods: ["generateContent"],
            })),
          }),
        );
      }
      return url.includes("gemini-2.5-flash:") ? answer() : overloaded();
    });
    const result = generateText(request);
    await vi.runAllTimersAsync();
    await expect(result).resolves.toBe('{"ok":true}');
    expect(urls.at(-1)).toContain("gemini-2.5-flash:generateContent");
  });

  it("shows Gemini's own error message when every attempt fails", async () => {
    setup(() => overloaded());
    const result = generateText(request).catch((error: Error) => error.message);
    await vi.runAllTimersAsync();
    const message = await result;
    expect(message).toContain("error 503");
    expect(message).toContain("This model is currently experiencing high demand.");
  });

  it("only offers other fast models as fallbacks", () => {
    expect(
      pickFallbackModels(
        ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-pro", "gemini-flash-latest"],
        "gemini-2.5-flash",
      ),
    ).toEqual(["gemini-2.5-flash-lite"]);
  });
});
