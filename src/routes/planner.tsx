import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

import { AiSetupNotice } from "@/components/app/ai-setup-notice";
import { CopyButton } from "@/components/app/copy-button";
import { Field } from "@/components/app/field";
import { GenerateButton } from "@/components/app/generate-button";
import { OutputPanel } from "@/components/app/output-panel";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { SegmentedControl } from "@/components/app/segmented-control";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAiTask } from "@/hooks/use-ai-task";
import {
  PLAN_TYPES,
  PRIORITIES,
  type PlanBlock,
  type PlanType,
  type PlannerTask,
  type Priority,
  formatPlan,
  generatePlan,
  validatePlannerInput,
  validateTask,
} from "@/lib/ai/tasks";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/planner")({
  head: () =>
    pageHead(
      "AI Task Planner",
      "Turn your tasks, priorities and deadlines into a realistic daily or weekly schedule.",
    ),
  component: PlannerPage,
});

const PRIORITY_STYLES: Record<string, string> = {
  High: "border-pink/40 bg-pink/10 text-pink",
  Medium: "border-primary/40 bg-primary/10 text-primary",
  Low: "border-border bg-secondary text-muted-foreground",
};

function PriorityBadge({ value }: { value: string }) {
  if (!value) return null;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium",
        PRIORITY_STYLES[value] ?? "border-border bg-secondary text-muted-foreground",
      )}
    >
      {value}
    </span>
  );
}

const selectClass =
  "h-9 w-full rounded-xl border border-input bg-surface px-3 text-sm focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden";

function localIsoDate(date: Date) {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}

function PlannerPage() {
  const [tasks, setTasks] = useState<PlannerTask[]>([]);
  const [draft, setDraft] = useState({
    title: "",
    priority: "Medium" as Priority,
    deadline: "",
    hours: "",
  });
  const [draftError, setDraftError] = useState<string | null>(null);
  const [planType, setPlanType] = useState<PlanType>("Daily");
  const [startDate, setStartDate] = useState("");
  const [dayStart, setDayStart] = useState("09:00");
  const [dayEnd, setDayEnd] = useState("17:30");
  const [notes, setNotes] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const { result, setResult, loading, error, run } = useAiTask(generatePlan);

  // The date depends on the visitor's clock, so it is set after the page loads.
  useEffect(() => {
    setStartDate((current) => current || localIsoDate(new Date()));
  }, []);

  const addTask = () => {
    const problem = validateTask(draft);
    setDraftError(problem);
    if (problem) return;
    setTasks((current) => [
      ...current,
      { ...draft, title: draft.title.trim(), id: crypto.randomUUID() },
    ]);
    setDraft({ title: "", priority: "Medium", deadline: "", hours: "" });
    setInputError(null);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const input = { tasks, planType, startDate, dayStart, dayEnd, notes };
    const problem = validatePlannerInput(input);
    setInputError(problem);
    if (!problem) void run(input);
  };

  const updateBlock = (dayIndex: number, blockIndex: number, patch: Partial<PlanBlock>) => {
    if (!result) return;
    setResult({
      ...result,
      days: result.days.map((day, d) =>
        d === dayIndex
          ? {
              ...day,
              blocks: day.blocks.map((b, i) => (i === blockIndex ? { ...b, ...patch } : b)),
            }
          : day,
      ),
    });
  };

  const removeBlock = (dayIndex: number, blockIndex: number) => {
    if (!result) return;
    setResult({
      ...result,
      days: result.days.map((day, d) =>
        d === dayIndex ? { ...day, blocks: day.blocks.filter((_, i) => i !== blockIndex) } : day,
      ),
    });
  };

  return (
    <>
      <PageHeader
        icon={CalendarClock}
        title="AI Task Planner"
        description="Add what's on your plate. The assistant puts urgent and important work first and builds a schedule you can actually keep."
      />
      <AiSetupNotice />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel className="animate-fade-up min-w-0">
          <form onSubmit={onSubmit} noValidate className="space-y-6">
            <fieldset className="space-y-3">
              <legend className="mb-3 text-sm font-medium">Add a task</legend>
              <Field label="Task" htmlFor="task-title" error={draftError}>
                <Input
                  id="task-title"
                  value={draft.title}
                  onChange={(e) => {
                    setDraft({ ...draft, title: e.target.value });
                    if (draftError) setDraftError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTask();
                    }
                  }}
                  placeholder="e.g. Finish the budget report"
                  className="rounded-xl bg-surface"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Priority" htmlFor="task-priority">
                  <select
                    id="task-priority"
                    value={draft.priority}
                    onChange={(e) => {
                      const next = PRIORITIES.find((p) => p === e.target.value);
                      if (next) setDraft({ ...draft, priority: next });
                    }}
                    className={selectClass}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Deadline" htmlFor="task-deadline" optional>
                  <Input
                    id="task-deadline"
                    type="date"
                    value={draft.deadline}
                    onChange={(e) => setDraft({ ...draft, deadline: e.target.value })}
                    className="rounded-xl bg-surface"
                  />
                </Field>
                <div className="col-span-2">
                  <Field label="Hours" htmlFor="task-hours" optional>
                    <Input
                      id="task-hours"
                      type="number"
                      min="0.25"
                      step="0.25"
                      inputMode="decimal"
                      value={draft.hours}
                      onChange={(e) => {
                        setDraft({ ...draft, hours: e.target.value });
                        if (draftError) setDraftError(null);
                      }}
                      placeholder="Estimate"
                      className="rounded-xl bg-surface"
                    />
                  </Field>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-xl"
                onClick={addTask}
              >
                <Plus /> Add task
              </Button>
            </fieldset>

            <div className="space-y-2">
              <h2 className="text-sm font-medium">Your tasks ({tasks.length})</h2>
              {tasks.length === 0 ? (
                <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                  No tasks yet. Add your first one above.
                </p>
              ) : (
                <ul className="space-y-2">
                  {tasks.map((task) => (
                    <li
                      key={task.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border bg-surface p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{task.title}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <PriorityBadge value={task.priority} />
                          <span>{task.deadline ? `Due ${task.deadline}` : "No deadline"}</span>
                          {task.hours ? <span>{task.hours}h</span> : null}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${task.title}`}
                        className="rounded-lg text-muted-foreground hover:text-destructive"
                        onClick={() =>
                          setTasks((current) => current.filter((t) => t.id !== task.id))
                        }
                      >
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-4 border-t pt-5">
              <div className="space-y-2">
                <p className="text-sm font-medium">Plan type</p>
                <SegmentedControl
                  label="Plan type"
                  options={PLAN_TYPES}
                  value={planType}
                  onChange={setPlanType}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Field label="Start date" htmlFor="plan-start">
                    <Input
                      id="plan-start"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="rounded-xl bg-surface"
                    />
                  </Field>
                </div>
                <Field label="Day starts" htmlFor="plan-day-start">
                  <Input
                    id="plan-day-start"
                    type="time"
                    value={dayStart}
                    onChange={(e) => setDayStart(e.target.value)}
                    className="rounded-xl bg-surface"
                  />
                </Field>
                <Field label="Day ends" htmlFor="plan-day-end">
                  <Input
                    id="plan-day-end"
                    type="time"
                    value={dayEnd}
                    onChange={(e) => setDayEnd(e.target.value)}
                    className="rounded-xl bg-surface"
                  />
                </Field>
              </div>
              <Field label="Anything else to consider?" htmlFor="plan-notes" optional>
                <Textarea
                  id="plan-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g. Team meeting 14:00-15:00 on Tuesday, no deep work after 16:00"
                  className="rounded-xl bg-surface"
                />
              </Field>
            </div>

            {inputError ? (
              <p role="alert" className="text-sm text-destructive">
                {inputError}
              </p>
            ) : null}
            <GenerateButton loading={loading} label="Build my schedule" loadingLabel="Planning…" />
          </form>
        </Panel>

        <OutputPanel
          title="Your schedule"
          loading={loading}
          loadingLabel="Prioritising and scheduling your tasks…"
          error={error}
          hasResult={result !== null}
          emptyHint="Your daily or weekly schedule will appear here, with every block editable."
          actions={
            result ? <CopyButton getText={() => formatPlan(result)} label="Copy schedule" /> : null
          }
        >
          {result ? (
            <>
              <Field label="Overview" htmlFor="plan-overview">
                <Textarea
                  id="plan-overview"
                  value={result.overview}
                  onChange={(e) => setResult({ ...result, overview: e.target.value })}
                  rows={3}
                  className="rounded-xl bg-surface leading-relaxed"
                />
              </Field>

              {result.days.map((day, dayIndex) => (
                <div key={dayIndex} className="space-y-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <span className="bg-brand-gradient size-2 rounded-full" />
                    {day.day}
                  </h3>
                  {day.blocks.length === 0 ? (
                    <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
                      Nothing scheduled.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {day.blocks.map((block, blockIndex) => {
                        const label = `${day.day} block ${blockIndex + 1}`;
                        return (
                          <li
                            key={blockIndex}
                            className="grid gap-2 rounded-xl border bg-surface p-3 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]"
                          >
                            <Input
                              aria-label={`${label} time`}
                              value={block.time}
                              onChange={(e) =>
                                updateBlock(dayIndex, blockIndex, { time: e.target.value })
                              }
                              className="rounded-lg font-mono text-sm text-primary"
                            />
                            <div className="min-w-0 space-y-2">
                              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                                <Input
                                  aria-label={`${label} task`}
                                  value={block.task}
                                  onChange={(e) =>
                                    updateBlock(dayIndex, blockIndex, { task: e.target.value })
                                  }
                                  className="rounded-lg font-medium"
                                />
                                <PriorityBadge value={block.priority} />
                              </div>
                              <Input
                                aria-label={`${label} note`}
                                value={block.note}
                                onChange={(e) =>
                                  updateBlock(dayIndex, blockIndex, { note: e.target.value })
                                }
                                placeholder="Note"
                                className="rounded-lg text-sm text-muted-foreground"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Remove ${label}`}
                              className="justify-self-end rounded-lg text-muted-foreground hover:text-destructive"
                              onClick={() => removeBlock(dayIndex, blockIndex)}
                            >
                              <Trash2 />
                            </Button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ))}

              {result.unscheduled.length > 0 ? (
                <div className="rounded-xl border border-pink/30 bg-pink/5 p-4">
                  <h3 className="mb-2 text-sm font-semibold text-pink">Couldn't fit in</h3>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {result.unscheduled.map((item, index) => (
                      <li key={index}>
                        <span className="font-medium text-foreground">{item.task}</span>
                        {item.reason ? `: ${item.reason}` : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <Field label="Tips" htmlFor="plan-tips" hint="One tip per line.">
                <Textarea
                  id="plan-tips"
                  value={result.tips.join("\n")}
                  onChange={(e) => setResult({ ...result, tips: e.target.value.split("\n") })}
                  rows={Math.max(2, result.tips.length + 1)}
                  className="rounded-xl bg-surface leading-relaxed"
                />
              </Field>
            </>
          ) : null}
        </OutputPanel>
      </div>
    </>
  );
}
