import { createFileRoute } from "@tanstack/react-router";
import { NotebookPen, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";

import { AiSetupNotice } from "@/components/app/ai-setup-notice";
import { CopyButton } from "@/components/app/copy-button";
import { Field } from "@/components/app/field";
import { GenerateButton } from "@/components/app/generate-button";
import { OutputPanel } from "@/components/app/output-panel";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAiTask } from "@/hooks/use-ai-task";
import {
  type ActionItem,
  INPUT_MAX_CHARS,
  formatMeeting,
  summarizeMeeting,
  validateMeetingInput,
} from "@/lib/ai/tasks";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/meetings")({
  head: () =>
    pageHead(
      "Meeting Notes Summarizer",
      "Turn pasted meeting notes into a concise summary, key decisions, action items, owners and deadlines.",
    ),
  component: MeetingsPage,
});

function MeetingsPage() {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const { result, setResult, loading, error, run } = useAiTask(summarizeMeeting);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const input = { title, notes };
    const problem = validateMeetingInput(input);
    setInputError(problem);
    if (!problem) void run(input);
  };

  const updateAction = (index: number, patch: Partial<ActionItem>) => {
    if (!result) return;
    setResult({
      ...result,
      actionItems: result.actionItems.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });
  };

  return (
    <>
      <PageHeader
        icon={NotebookPen}
        title="Meeting Notes Summarizer"
        description="Paste rough notes or a transcript. Get the outcome, the decisions and who owes what by when."
      />
      <AiSetupNotice />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel className="animate-fade-up min-w-0">
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <Field label="Meeting title" htmlFor="meeting-title" optional>
              <Input
                id="meeting-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Q1 launch sync"
                className="rounded-xl bg-surface"
              />
            </Field>
            <Field
              label="Meeting notes"
              htmlFor="meeting-notes"
              error={inputError}
              hint={`${notes.length.toLocaleString("en-GB")} / ${INPUT_MAX_CHARS.toLocaleString("en-GB")} characters`}
            >
              <Textarea
                id="meeting-notes"
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (inputError) setInputError(null);
                }}
                rows={14}
                aria-invalid={inputError ? true : undefined}
                placeholder="Paste your notes here: who attended, what was discussed, what was agreed and any follow-ups."
                className="rounded-xl bg-surface"
              />
            </Field>
            <GenerateButton loading={loading} label="Summarise notes" loadingLabel="Summarising…" />
          </form>
        </Panel>

        <OutputPanel
          title="Meeting summary"
          loading={loading}
          loadingLabel="Reading your notes…"
          error={error}
          hasResult={result !== null}
          emptyHint="The summary, decisions and action items will appear here."
          actions={
            result ? <CopyButton getText={() => formatMeeting(result)} label="Copy all" /> : null
          }
        >
          {result ? (
            <>
              <Field label="Summary" htmlFor="meeting-summary">
                <Textarea
                  id="meeting-summary"
                  value={result.summary}
                  onChange={(e) => setResult({ ...result, summary: e.target.value })}
                  rows={5}
                  className="rounded-xl bg-surface leading-relaxed"
                />
              </Field>
              <Field
                label="Key decisions"
                htmlFor="meeting-decisions"
                hint="One decision per line."
              >
                <Textarea
                  id="meeting-decisions"
                  value={result.keyDecisions.join("\n")}
                  onChange={(e) =>
                    setResult({ ...result, keyDecisions: e.target.value.split("\n") })
                  }
                  rows={Math.max(3, result.keyDecisions.length + 1)}
                  placeholder="No decisions were recorded in these notes."
                  className="rounded-xl bg-surface leading-relaxed"
                />
              </Field>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium">Action items</h3>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-lg text-primary"
                    onClick={() =>
                      setResult({
                        ...result,
                        actionItems: [...result.actionItems, { task: "", owner: "", deadline: "" }],
                      })
                    }
                  >
                    <Plus /> Add item
                  </Button>
                </div>
                {result.actionItems.length === 0 ? (
                  <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                    No action items were found in these notes.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {result.actionItems.map((item, index) => (
                      <li
                        key={index}
                        className="grid gap-2 rounded-xl border bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_auto]"
                      >
                        <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                          <Input
                            aria-label={`Action item ${index + 1} task`}
                            value={item.task}
                            onChange={(e) => updateAction(index, { task: e.target.value })}
                            placeholder="Task"
                            className="rounded-lg sm:col-span-2"
                          />
                          <Input
                            aria-label={`Action item ${index + 1} owner`}
                            value={item.owner}
                            onChange={(e) => updateAction(index, { owner: e.target.value })}
                            placeholder="Owner"
                            className="rounded-lg"
                          />
                          <Input
                            aria-label={`Action item ${index + 1} deadline`}
                            value={item.deadline}
                            onChange={(e) => updateAction(index, { deadline: e.target.value })}
                            placeholder="Deadline"
                            className="rounded-lg"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove action item ${index + 1}`}
                          className="justify-self-end rounded-lg text-muted-foreground hover:text-destructive"
                          onClick={() =>
                            setResult({
                              ...result,
                              actionItems: result.actionItems.filter((_, i) => i !== index),
                            })
                          }
                        >
                          <Trash2 />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : null}
        </OutputPanel>
      </div>
    </>
  );
}
