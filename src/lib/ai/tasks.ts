import { z } from "zod";

import { generateText, type GenerateRequest } from "./client";
import { AiError } from "./errors";
import { extractJson } from "./parse";

const text = z.string().catch("");

function parseResult<T>(schema: z.ZodType<T>, raw: string): T {
  const parsed = schema.safeParse(extractJson(raw));
  if (!parsed.success) {
    throw new AiError("The AI returned an answer in an unexpected format. Please try again.");
  }
  return parsed.data;
}

function today(): string {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/* ------------------------------- Email ------------------------------- */

export const TONES = ["Formal", "Friendly", "Persuasive"] as const;
export type Tone = (typeof TONES)[number];

export const EMAIL_LENGTHS = ["Short", "Medium", "Detailed"] as const;
export type EmailLength = (typeof EMAIL_LENGTHS)[number];

const TONE_GUIDE: Record<Tone, string> = {
  Formal:
    "Formal: respectful, precise and businesslike. No contractions, slang or exclamation marks. Polite, measured sign-off.",
  Friendly:
    "Friendly: warm, approachable and conversational while still professional. Contractions are fine. Short, upbeat sentences.",
  Persuasive:
    "Persuasive: confident and benefit-led. Open with why it matters to the reader, support the request with concrete reasons taken from the brief, and end with one clear call to action.",
};

const LENGTH_GUIDE: Record<EmailLength, string> = {
  Short: "about 60-100 words",
  Medium: "about 120-180 words",
  Detailed: "about 220-320 words, with short paragraphs",
};

export interface EmailInput {
  instructions: string;
  recipient: string;
  sender: string;
  tone: Tone;
  length: EmailLength;
}

export const EMAIL_MIN_CHARS = 15;
export const INPUT_MAX_CHARS = 12000;

export function validateEmailInput(input: EmailInput): string | null {
  const length = input.instructions.trim().length;
  if (length === 0) return "Tell the assistant what the email should say.";
  if (length < EMAIL_MIN_CHARS) {
    return `Add a little more detail (at least ${EMAIL_MIN_CHARS} characters) so the email fits your situation.`;
  }
  if (length > INPUT_MAX_CHARS) return "That's too long. Please shorten your instructions.";
  return null;
}

const emailSchema = z.object({ subject: text, body: z.string().min(1) });
export type EmailResult = z.infer<typeof emailSchema>;

export function buildEmailRequest(input: EmailInput): GenerateRequest {
  return {
    system: [
      "You are an expert workplace communications writer who drafts original, ready-to-send professional emails.",
      "Rules:",
      "- Write only from the brief the user gives. Use its specific names, dates, numbers and context.",
      "- Never invent facts, figures, commitments or names. If an essential detail is missing, use a short bracketed placeholder such as [date].",
      '- No filler openers ("I hope this email finds you well") and no generic template phrasing.',
      "- Structure: greeting, purpose in the first sentence, supporting detail, clear next step, sign-off.",
      "- Plain text only. Separate paragraphs with a blank line. No markdown.",
      'Respond with a single JSON object only: {"subject": string, "body": string}. The body includes the greeting and sign-off.',
    ].join("\n"),
    prompt: [
      `Today's date: ${today()}`,
      `Tone: ${TONE_GUIDE[input.tone]}`,
      `Length of body: ${LENGTH_GUIDE[input.length]}`,
      `Recipient: ${input.recipient.trim() || "not specified - use a neutral greeting"}`,
      `Sender name for the sign-off: ${input.sender.trim() || "not specified - sign off with [Your name]"}`,
      "",
      "Brief from the user:",
      '"""',
      input.instructions.trim(),
      '"""',
    ].join("\n"),
  };
}

export async function generateEmail(input: EmailInput): Promise<EmailResult> {
  return parseResult(emailSchema, await generateText(buildEmailRequest(input)));
}

export function formatEmail(result: EmailResult): string {
  return `Subject: ${result.subject}\n\n${result.body}`;
}

/* --------------------------- Meeting notes --------------------------- */

export interface MeetingInput {
  title: string;
  notes: string;
}

export const NOTES_MIN_CHARS = 40;

export function validateMeetingInput(input: MeetingInput): string | null {
  const length = input.notes.trim().length;
  if (length === 0) return "Paste your meeting notes to summarise them.";
  if (length < NOTES_MIN_CHARS) {
    return `These notes are very short. Paste at least ${NOTES_MIN_CHARS} characters so there is something to summarise.`;
  }
  if (length > INPUT_MAX_CHARS) {
    return `These notes are too long (${length.toLocaleString("en-GB")} characters). Please trim them to ${INPUT_MAX_CHARS.toLocaleString("en-GB")} or fewer.`;
  }
  return null;
}

const actionItemSchema = z.object({ task: z.string(), owner: text, deadline: text });
export type ActionItem = z.infer<typeof actionItemSchema>;

const meetingSchema = z.object({
  summary: z.string().min(1),
  keyDecisions: z.array(z.string()).catch([]),
  actionItems: z.array(actionItemSchema).catch([]),
});
export type MeetingResult = z.infer<typeof meetingSchema>;

export function buildMeetingRequest(input: MeetingInput): GenerateRequest {
  return {
    system: [
      "You are a meticulous chief of staff who turns raw meeting notes into an accurate record.",
      "Rules:",
      "- Use only information present in the notes. Never invent decisions, owners or dates.",
      "- summary: 2-4 sentences covering purpose, main discussion points and outcome.",
      "- keyDecisions: each decision the group actually made, one short sentence each. Empty array if none.",
      '- actionItems: every follow-up task. `task` starts with a verb. `owner` is the person or team responsible, or "Unassigned" when the notes don\'t say. `deadline` is the date or timeframe as stated in the notes, or "Not specified".',
      '- Resolve relative dates ("next Friday") against today\'s date only when unambiguous; otherwise keep the original wording.',
      "- Be concise and neutral. No markdown.",
      'Respond with a single JSON object only: {"summary": string, "keyDecisions": string[], "actionItems": [{"task": string, "owner": string, "deadline": string}]}.',
    ].join("\n"),
    prompt: [
      `Today's date: ${today()}`,
      `Meeting title: ${input.title.trim() || "not provided"}`,
      "",
      "Meeting notes:",
      '"""',
      input.notes.trim(),
      '"""',
    ].join("\n"),
  };
}

export async function summarizeMeeting(input: MeetingInput): Promise<MeetingResult> {
  return parseResult(meetingSchema, await generateText(buildMeetingRequest(input)));
}

export function formatMeeting(result: MeetingResult): string {
  const decisions = result.keyDecisions.length
    ? result.keyDecisions.map((d) => `- ${d}`).join("\n")
    : "- None recorded";
  const actions = result.actionItems.length
    ? result.actionItems
        .map(
          (a) =>
            `- ${a.task} | Owner: ${a.owner || "Unassigned"} | Deadline: ${a.deadline || "Not specified"}`,
        )
        .join("\n")
    : "- None recorded";
  return `SUMMARY\n${result.summary}\n\nKEY DECISIONS\n${decisions}\n\nACTION ITEMS\n${actions}`;
}

/* ---------------------------- Task planner ---------------------------- */

export const PRIORITIES = ["High", "Medium", "Low"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PLAN_TYPES = ["Daily", "Weekly"] as const;
export type PlanType = (typeof PLAN_TYPES)[number];

export interface PlannerTask {
  id: string;
  title: string;
  priority: Priority;
  /** ISO date (yyyy-mm-dd) or empty when there is no deadline. */
  deadline: string;
  /** Estimated hours as typed, or empty when unknown. */
  hours: string;
}

export interface PlannerInput {
  tasks: PlannerTask[];
  planType: PlanType;
  startDate: string;
  dayStart: string;
  dayEnd: string;
  notes: string;
}

export function validateTask(task: Pick<PlannerTask, "title" | "hours">): string | null {
  if (!task.title.trim()) return "Give the task a name.";
  if (task.hours.trim()) {
    const hours = Number(task.hours);
    if (!Number.isFinite(hours) || hours <= 0) return "Estimated hours must be more than 0.";
    if (hours > 80) return "Estimated hours must be 80 or fewer.";
  }
  return null;
}

export function validatePlannerInput(input: PlannerInput): string | null {
  if (input.tasks.length === 0) return "Add at least one task to plan.";
  if (!input.startDate) return "Choose a start date.";
  if (!input.dayStart || !input.dayEnd) return "Set your working hours.";
  if (input.dayEnd <= input.dayStart) return "Your working day must end after it starts.";
  return null;
}

const blockSchema = z.object({ time: text, task: z.string(), priority: text, note: text });
export type PlanBlock = z.infer<typeof blockSchema>;

const daySchema = z.object({ day: z.string(), blocks: z.array(blockSchema).catch([]) });
export type PlanDay = z.infer<typeof daySchema>;

const planSchema = z.object({
  overview: text,
  days: z.array(daySchema).min(1),
  unscheduled: z.array(z.object({ task: z.string(), reason: text })).catch([]),
  tips: z.array(z.string()).catch([]),
});
export type PlanResult = z.infer<typeof planSchema>;

export function buildPlannerRequest(input: PlannerInput): GenerateRequest {
  const taskLines = input.tasks.map((task, index) => {
    const deadline = task.deadline || "none";
    const hours = task.hours.trim() ? `${task.hours.trim()}h` : "not given - estimate it";
    return `${index + 1}. ${task.title.trim()} | priority: ${task.priority} | deadline: ${deadline} | estimated effort: ${hours}`;
  });
  const span =
    input.planType === "Daily"
      ? "a single working day (the start date)"
      : "the 5 working days starting on the start date (skip Saturday and Sunday)";

  return {
    system: [
      "You are a pragmatic productivity coach who builds realistic work schedules.",
      "Rules:",
      "- Rank work with the Eisenhower principle: urgent and important first. Urgency comes from the deadline relative to the start date; importance from the stated priority. Overdue or due-today tasks go first.",
      "- Schedule only inside the working hours given. Never overlap blocks.",
      "- Put demanding, high-priority work in the morning. Split anything longer than 2 hours into focused blocks.",
      "- Include a lunch break and short breaks; keep total focused work realistic (no more than about 80% of the working day).",
      "- Schedule every task before its deadline when possible. If the workload doesn't fit, list what was left out in `unscheduled` with the reason - never squeeze it in unrealistically.",
      "- Use the user's task names exactly. Do not invent tasks other than breaks.",
      '- `day` is the weekday and date (e.g. "Monday 14 Dec"). `time` is a 24-hour range like "09:00-10:30". `priority` is High, Medium, Low or Break. `note` is one short reason or tip for that block.',
      "- `overview`: 1-2 sentences on the plan's logic. `tips`: up to 3 specific suggestions based on this workload.",
      'Respond with a single JSON object only: {"overview": string, "days": [{"day": string, "blocks": [{"time": string, "task": string, "priority": string, "note": string}]}], "unscheduled": [{"task": string, "reason": string}], "tips": string[]}.',
    ].join("\n"),
    prompt: [
      `Today's date: ${today()}`,
      `Plan type: ${input.planType} - cover ${span}`,
      `Start date: ${input.startDate}`,
      `Working hours: ${input.dayStart} to ${input.dayEnd}`,
      `Extra constraints from the user: ${input.notes.trim() || "none"}`,
      "",
      "Tasks:",
      ...taskLines,
    ].join("\n"),
  };
}

export async function generatePlan(input: PlannerInput): Promise<PlanResult> {
  return parseResult(planSchema, await generateText(buildPlannerRequest(input)));
}

export function formatPlan(result: PlanResult): string {
  const parts: string[] = [];
  if (result.overview) parts.push(result.overview);
  for (const day of result.days) {
    const blocks = day.blocks.map((b) => `  ${b.time}  ${b.task}${b.note ? ` - ${b.note}` : ""}`);
    parts.push([day.day.toUpperCase(), ...blocks].join("\n"));
  }
  if (result.unscheduled.length) {
    parts.push(
      ["NOT SCHEDULED", ...result.unscheduled.map((u) => `  - ${u.task}: ${u.reason}`)].join("\n"),
    );
  }
  if (result.tips.length) {
    parts.push(["TIPS", ...result.tips.map((t) => `  - ${t}`)].join("\n"));
  }
  return parts.join("\n\n");
}
