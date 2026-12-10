import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarClock,
  KeyRound,
  Mail,
  NotebookPen,
  PencilLine,
  Sparkles,
} from "lucide-react";

import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Dashboard",
      "Your AI workspace for professional emails, meeting summaries and realistic task schedules.",
    ),
  component: Index,
});

const TOOLS = [
  {
    to: "/email",
    icon: Mail,
    title: "Smart Email Generator",
    description:
      "Turn a few lines of instruction into a polished email in a Formal, Friendly or Persuasive tone.",
    cta: "Write an email",
  },
  {
    to: "/meetings",
    icon: NotebookPen,
    title: "Meeting Notes Summarizer",
    description:
      "Paste raw notes and get a concise summary, key decisions, action items, owners and deadlines.",
    cta: "Summarise notes",
  },
  {
    to: "/planner",
    icon: CalendarClock,
    title: "AI Task Planner",
    description:
      "List tasks with priorities and deadlines and get a realistic daily or weekly schedule.",
    cta: "Plan my work",
  },
] as const;

const STEPS = [
  {
    icon: KeyRound,
    title: "Connect your AI",
    text: "Add your own Google Gemini or OpenAI key once. It stays in your browser.",
  },
  {
    icon: Sparkles,
    title: "Describe what you need",
    text: "Every result is generated fresh from your own input, never from a template.",
  },
  {
    icon: PencilLine,
    title: "Review, edit and copy",
    text: "Fine-tune any output right on the page, then copy it in one click.",
  },
] as const;

function Index() {
  return (
    <div className="space-y-8">
      <Panel className="animate-fade-up relative overflow-hidden p-6 sm:p-10">
        <div className="bg-brand-gradient pointer-events-none absolute -top-24 -right-16 size-64 rounded-full opacity-20 blur-3xl" />
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" aria-hidden /> Your AI workspace
        </p>
        <h1 className="max-w-2xl text-3xl font-semibold text-balance sm:text-5xl">
          Get through the busywork <span className="text-brand-gradient">faster</span>.
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground sm:text-lg">
          Draft emails, distil meetings and plan your week with three focused AI tools that run
          entirely in your browser.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="h-11 rounded-xl px-5 font-semibold shadow-glow">
            <Link to="/email">
              Start with an email <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-xl px-5">
            <Link to="/settings">Connect your AI</Link>
          </Button>
        </div>
      </Panel>

      <section aria-labelledby="tools-heading">
        <h2 id="tools-heading" className="mb-4 text-lg font-semibold">
          Tools
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {TOOLS.map((tool, index) => (
            <Link
              key={tool.to}
              to={tool.to}
              style={{ animationDelay: `${80 + index * 80}ms` }}
              className="group animate-fade-up flex flex-col rounded-2xl border bg-card p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-glow focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
            >
              <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <tool.icon className="size-5" aria-hidden />
              </span>
              <h3 className="text-lg font-semibold">{tool.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {tool.description}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-pink">
                {tool.cta}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="mb-4 text-lg font-semibold">
          How it works
        </h2>
        <Panel className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step.title} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-pink/30 bg-pink/10 text-pink">
                <step.icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">Step {index + 1}</p>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
              </div>
            </div>
          ))}
        </Panel>
      </section>
    </div>
  );
}
