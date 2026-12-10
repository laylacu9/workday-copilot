import { createFileRoute } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { type FormEvent, useState } from "react";

import { AiSetupNotice } from "@/components/app/ai-setup-notice";
import { CopyButton } from "@/components/app/copy-button";
import { Field } from "@/components/app/field";
import { GenerateButton } from "@/components/app/generate-button";
import { OutputPanel } from "@/components/app/output-panel";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { SegmentedControl } from "@/components/app/segmented-control";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAiTask } from "@/hooks/use-ai-task";
import {
  EMAIL_LENGTHS,
  type EmailLength,
  TONES,
  type Tone,
  formatEmail,
  generateEmail,
  validateEmailInput,
} from "@/lib/ai/tasks";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/email")({
  head: () =>
    pageHead(
      "Smart Email Generator",
      "Generate original, context-aware professional emails in a Formal, Friendly or Persuasive tone.",
    ),
  component: EmailPage,
});

function EmailPage() {
  const [instructions, setInstructions] = useState("");
  const [recipient, setRecipient] = useState("");
  const [sender, setSender] = useState("");
  const [tone, setTone] = useState<Tone>("Formal");
  const [length, setLength] = useState<EmailLength>("Medium");
  const [inputError, setInputError] = useState<string | null>(null);
  const { result, setResult, loading, error, run } = useAiTask(generateEmail);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const input = { instructions, recipient, sender, tone, length };
    const problem = validateEmailInput(input);
    setInputError(problem);
    if (!problem) void run(input);
  };

  return (
    <>
      <PageHeader
        icon={Mail}
        title="Smart Email Generator"
        description="Describe the situation in your own words. The assistant writes an original email around your details."
      />
      <AiSetupNotice />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel className="animate-fade-up min-w-0">
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <Field
              label="What should the email say?"
              htmlFor="email-instructions"
              error={inputError}
              hint="Include who it's for, the purpose and any dates, numbers or names to mention."
            >
              <Textarea
                id="email-instructions"
                value={instructions}
                onChange={(e) => {
                  setInstructions(e.target.value);
                  if (inputError) setInputError(null);
                }}
                rows={7}
                aria-invalid={inputError ? true : undefined}
                placeholder="e.g. Ask the supplier to move Thursday's delivery to Monday because our warehouse is closed for stocktake, and confirm the new time by Friday."
                className="rounded-xl bg-surface"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Recipient" htmlFor="email-recipient" optional>
                <Input
                  id="email-recipient"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="Name or role"
                  className="rounded-xl bg-surface"
                />
              </Field>
              <Field label="Your name" htmlFor="email-sender" optional>
                <Input
                  id="email-sender"
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="For the sign-off"
                  className="rounded-xl bg-surface"
                />
              </Field>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Tone</p>
              <SegmentedControl label="Tone" options={TONES} value={tone} onChange={setTone} />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Length</p>
              <SegmentedControl
                label="Length"
                options={EMAIL_LENGTHS}
                value={length}
                onChange={setLength}
              />
            </div>
            <GenerateButton loading={loading} label="Generate email" loadingLabel="Writing…" />
          </form>
        </Panel>

        <OutputPanel
          title="Your email"
          loading={loading}
          loadingLabel="Writing your email…"
          error={error}
          hasResult={result !== null}
          emptyHint="Your generated email will appear here, ready to edit and copy."
          actions={
            result ? <CopyButton getText={() => formatEmail(result)} label="Copy email" /> : null
          }
        >
          {result ? (
            <>
              <Field label="Subject" htmlFor="email-subject">
                <Input
                  id="email-subject"
                  value={result.subject}
                  onChange={(e) => setResult({ ...result, subject: e.target.value })}
                  className="rounded-xl bg-surface font-medium"
                />
              </Field>
              <Field label="Message" htmlFor="email-body">
                <Textarea
                  id="email-body"
                  value={result.body}
                  onChange={(e) => setResult({ ...result, body: e.target.value })}
                  rows={16}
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
