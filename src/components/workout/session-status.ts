/*
  One vocabulary for "what happened on this day".

  `workout_sessions.status` has five values and the UI adds a sixth — no row at
  all — and every workout surface (today's hero, the week strip, a session row,
  the history calendar) has to colour and name the same six the same way. Kept
  here rather than duplicated per card so a day can never read "Rest" in mint on
  one card and "Rest" in cyan on the next.

  Pure data: no "use client", so a server component can import it too.
*/

import type { WorkoutSession, WorkoutSessionStatus } from "@/lib/types";

/** A session status, plus the "nothing logged" case no database row expresses. */
export type DayStatus = WorkoutSessionStatus | "none";

export const STATUS_LOOK: Record<DayStatus, { label: string; short: string; accent: string; icon: string }> = {
  completed: { label: "Completed", short: "Done", accent: "var(--accent-mint)", icon: "Check" },
  in_progress: { label: "In progress", short: "Live", accent: "var(--accent-blue)", icon: "Play" },
  planned: { label: "Planned", short: "Planned", accent: "var(--accent-purple)", icon: "Target" },
  rest: { label: "Rest day", short: "Rest", accent: "var(--accent-cyan)", icon: "Moon" },
  skipped: { label: "Skipped", short: "Skipped", accent: "var(--accent-orange)", icon: "Ban" },
  none: { label: "Not logged", short: "—", accent: "var(--fg-muted)", icon: "Minus" },
};

/** The status of a day, treating a missing session as `none`. */
export function dayStatus(session?: WorkoutSession | null): DayStatus {
  return session?.status ?? "none";
}

/** `4 x 5-8` / `3 x 12` / `4 sets` — the compact target notation every card uses. */
export function repRange(sets?: number, min?: number, max?: number): string {
  const reps = min && max && min !== max ? `${min}-${max}` : (min ?? max);
  if (sets && reps) return `${sets} x ${reps}`;
  if (sets) return `${sets} set${sets === 1 ? "" : "s"}`;
  return reps ? `${reps} reps` : "";
}
