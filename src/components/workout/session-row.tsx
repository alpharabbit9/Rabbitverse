"use client";

import Link from "next/link";
import { shortDate, weekdayShort } from "@/lib/dates";
import { tint } from "@/components/projects/card/status";
import { Icon } from "@/components/icon";
import { STATUS_LOOK } from "./session-status";
import { sessionSummary } from "@/lib/workout-analytics";
import { cn } from "@/lib/utils";
import type { WorkoutSession } from "@/lib/types";

/*
  One line of training history — used by B7 on the dashboard and (from Phase 4A)
  by the history page's session log.

  `href` is optional for the same reason the week strip's is: the session route
  arrives in Phase 3A, and until it does a row is a summary, not a dead link.
*/

export function SessionRow({ session, href, action }: { session: WorkoutSession; href?: string; action?: React.ReactNode }) {
  const look = STATUS_LOOK[session.status];
  const summary = sessionSummary(session);
  const label = session.planLabel || look.label;

  const detail =
    summary.sets > 0
      ? `${summary.exercises} exercise${summary.exercises === 1 ? "" : "s"} · ${summary.sets} sets · ${summary.volumeKg.toLocaleString()}kg`
      : look.label;

  const body = (
    <>
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-xl"
        style={{ color: look.accent, background: tint(look.accent, 12) }}
      >
        <Icon name={look.icon} size={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="truncate text-sm font-medium">{label}</span>
          <span className="shrink-0 text-xs text-fg-muted">
            {weekdayShort(session.date)} {shortDate(session.date)}
          </span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-fg-secondary">{detail}</span>
      </span>
    </>
  );

  const className = cn(
    "flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-border px-3 py-2 transition-colors",
    href && "hover:border-border-strong",
  );

  return (
    <li className="flex items-center gap-2">
      {href ? (
        <Link href={href} className={className}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
      {action}
    </li>
  );
}
