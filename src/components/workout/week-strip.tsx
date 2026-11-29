"use client";

import Link from "next/link";
import { WEEKDAYS, addDays, startOfWeek, weekOrder } from "@/lib/dates";
import { tint } from "@/components/projects/card/status";
import { STATUS_LOOK, type DayStatus } from "./session-status";
import { cn } from "@/lib/utils";
import type { WorkoutPlanDay, WorkoutSession, WorkoutLog } from "@/lib/types";

/*
  B2 — the seven days of the current week, in the user's own order.

  Weekdays are stored absolutely (Mon=0 … Sun=6) and `weekStart` only rotates the
  display, so this walks `weekOrder(weekStart)` and never renumbers anything.

  `hrefFor` is optional on purpose: the chips become links the moment
  `/workout/session/[date]` exists (Phase 3A). Until then they render as plain
  cells rather than as links into a 404.
*/

export function WeekStrip({
  today,
  weekStart = 0,
  logs,
  sessions,
  plan,
  hrefFor,
}: {
  today: string;
  weekStart?: number;
  /** The day-granular bridge — the only series that covers every day of the week. */
  logs: WorkoutLog[];
  /** Rich sessions, when loaded, for the more precise status (rest vs skipped). */
  sessions?: WorkoutSession[];
  plan: WorkoutPlanDay[];
  hrefFor?: (date: string) => string;
}) {
  const from = startOfWeek(today, weekStart);
  const byDate = new Map((sessions ?? []).map((s) => [s.date, s]));
  const logByDate = new Map(logs.map((l) => [l.date, l]));

  const days = weekOrder(weekStart).map((weekday, i) => {
    const date = addDays(from, i);
    const session = byDate.get(date);
    const log = logByDate.get(date);
    // A rich session knows rest from skipped; the thin log only knows done. A
    // future day inside this week has neither and stays "none".
    const status: DayStatus = session?.status ?? (log ? (log.done ? "completed" : "rest") : "none");
    return { date, weekday, status, plan: plan.find((d) => d.weekday === weekday) };
  });

  return (
    <ul className="space-y-1.5">
      {days.map((d) => {
        const look = STATUS_LOOK[d.status];
        const isToday = d.date === today;
        const isFuture = d.date > today;
        const label = d.plan?.label ?? "—";

        const body = (
          <>
            <span className="w-9 shrink-0 text-xs font-semibold text-fg-secondary">{WEEKDAYS[d.weekday]}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{label}</span>
            <span
              className="flex size-6 shrink-0 items-center justify-center rounded-full"
              style={{ color: look.accent, background: tint(look.accent, isFuture ? 8 : 14) }}
              aria-label={look.label}
            >
              <span className="sr-only">{look.label}</span>
              <IconDot status={d.status} />
            </span>
          </>
        );

        const className = cn(
          "flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors",
          isToday ? "border-[color:var(--accent-purple)] bg-card-hover/60" : "border-border",
          isFuture && "opacity-70",
          hrefFor && "hover:border-border-strong",
        );

        return (
          <li key={d.date}>
            {hrefFor ? (
              <Link href={hrefFor(d.date)} className={className}>
                {body}
              </Link>
            ) : (
              <div className={className}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A filled dot for a logged day, a hollow ring for one that has not happened. */
function IconDot({ status }: { status: DayStatus }) {
  const solid = status === "completed" || status === "in_progress";
  return (
    <span
      aria-hidden
      className={cn("block size-2 rounded-full", solid ? "bg-current" : "border-2 border-current")}
    />
  );
}
