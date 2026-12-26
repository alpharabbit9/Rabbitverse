"use client";

/*
  PageGuide — what this page is for and what to do on it, in three lines.

  Open on a first visit; once closed it shrinks to a small "How this works"
  button in the same place, so it can always be found again.
*/

import { Icon } from "@/components/icon";
import { MascotMoment } from "@/components/mascot/moment";
import { Button } from "@/components/ui/button";
import { useDismissed } from "./use-dismissed";

const GUIDES = {
  projects: {
    title: "How projects work",
    steps: [
      "Write an idea in plain words. The AI drafts the summary, features and milestones.",
      "Tick milestones as you finish them. That is what moves the progress ring.",
      "Log a short update on days you work on it. Each one counts as a day worked.",
    ],
  },
  workout: {
    title: "How workouts work",
    steps: [
      "Set up your week once under your plan: which days you train and which you rest.",
      "Each day, tap done or rest. Finished workouts feed your score and streak.",
      "Add your weight now and then to see the trend line move.",
    ],
  },
  expenses: {
    title: "How expenses work",
    steps: [
      "Log what you spend today or yesterday. Older days lock so the record stays honest.",
      "Set a weekly or monthly cap in Settings and you'll be warned before you reach it.",
      "Use the history panel to see where a month went, by category.",
    ],
  },
  mental: {
    title: "How check-ins work",
    steps: [
      "Pick how the day felt, from 1 to 5. That alone is a complete check-in.",
      "Add a line about why, if you like. It helps when you look back.",
      "Your entries are private to your account. Admins see counts, never content.",
    ],
  },
} as const;

/** Who stands beside the steps. Side-on, it looks at the text. */
const HOSTS = {
  projects: { state: "walking", pose: "front" },
  workout: { state: "running", pose: "run" },
  expenses: { state: "walking", pose: "side", flip: true },
  mental: { state: "sleeping", pose: "sit" },
} as const;

export function PageGuide({ page }: { page: keyof typeof GUIDES }) {
  const [dismissed, setDismissed] = useDismissed(`guide:${page}`);
  const guide = GUIDES[page];

  if (dismissed === null) return null;
  if (dismissed) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setDismissed(false)} faceClassName="gap-1.5 text-fg-muted">
        <Icon name="Lightbulb" size={13} />
        {guide.title}
      </Button>
    );
  }

  return (
    <section aria-label={guide.title} className="glass rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="Lightbulb" size={16} style={{ color: "var(--accent-gold)" }} />
          {guide.title}
        </h2>
        <Button size="sm" onClick={() => setDismissed(true)}>
          Got it
        </Button>
      </div>
      <div className="mt-3 flex items-center gap-5">
      <ol className="grid flex-1 gap-3 md:grid-cols-3 md:gap-5">
        {guide.steps.map((step, i) => (
          <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-fg-secondary">
            <span
              aria-hidden
              className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-card-hover text-[11px] font-semibold text-fg"
            >
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      <span className="-mb-2 mt-0.5 hidden sm:block">
        <MascotMoment {...HOSTS[page]} size={88} />
      </span>
      </div>
    </section>
  );
}
