"use client";

/*
  GettingStarted — a new account's first four actions.

  The ticks come from the user's real rows, not from clicks, so it can't claim
  something happened that didn't. It removes itself once everything is done.
*/

import Link from "next/link";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDismissed } from "./use-dismissed";

export interface StartProgress {
  mood: boolean;
  expense: boolean;
  workout: boolean;
  project: boolean;
}

const STEPS = [
  { key: "mood", href: "/mental-health", title: "Check in with your mood", why: "One tap. Starts your streak.", icon: "HeartPulse", accent: "var(--accent-orange)" },
  { key: "expense", href: "/quick-add", title: "Log something you spent", why: "Type it like a text message.", icon: "Wallet", accent: "var(--accent-mint)" },
  { key: "workout", href: "/workout", title: "Mark today: trained or rested", why: "One tap for either.", icon: "Dumbbell", accent: "var(--accent-purple)" },
  { key: "project", href: "/projects/new", title: "Turn an idea into a project", why: "The AI drafts the plan with you.", icon: "FolderKanban", accent: "var(--accent-blue)" },
] as const;

export function GettingStarted({ progress }: { progress: StartProgress }) {
  const [dismissed, setDismissed] = useDismissed("getting-started");
  const done = STEPS.filter((s) => progress[s.key]).length;
  if (dismissed !== false || done === STEPS.length) return null;

  return (
    <section aria-labelledby="getting-started" className="glass rounded-2xl p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="getting-started" className="heading-display text-[17px] font-semibold">
            {done === 0 ? "Start here" : `${done} of ${STEPS.length} done`}
          </h2>
          <p className="mt-0.5 text-sm text-fg-secondary">
            Your Life Score is built from four areas. Log one thing in each and it becomes yours.
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setDismissed(true)}>
          Hide
        </Button>
      </div>
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((s) => {
          const ok = progress[s.key];
          return (
            <li key={s.key}>
              <Link
                href={s.href}
                className={cn(
                  "flex h-full min-h-16 items-center gap-3 rounded-xl border border-border px-3.5 py-3 transition-colors hover:border-border-strong hover:bg-card-hover",
                  ok && "opacity-65",
                )}
              >
                <Icon name={ok ? "CheckCircle2" : s.icon} size={20} className="shrink-0" style={{ color: ok ? "var(--accent-mint)" : s.accent }} />
                <span className="min-w-0">
                  <span className={cn("block text-sm font-medium", ok && "line-through")}>{s.title}</span>
                  <span className="block text-xs text-fg-muted">{ok ? "Done" : s.why}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
