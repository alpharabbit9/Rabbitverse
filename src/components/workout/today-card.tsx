"use client";

import { motion } from "motion/react";
import { Icon } from "@/components/icon";
import { SectionCard } from "@/components/projects/detail/section-card";
import { tint } from "@/components/projects/card/status";
import { STATUS_LOOK, dayStatus, repRange, type DayStatus } from "./session-status";
import { sessionSummary } from "@/lib/workout-analytics";
import { WEEKDAYS_LONG, weekdayMon0 } from "@/lib/dates";
import type { WorkoutPlanDay, WorkoutSession } from "@/lib/types";

/*
  B1 — the dashboard's hero. "What am I doing today, and did I do it?"

  It reads from two places and prefers the truthful one: if a session row exists
  it shows what actually happened (its frozen label, its real exercises); with no
  row it falls back to the plan day's template. That ordering matters — renaming
  Tuesday to "Legs" must not retitle the Push session you already logged.

  `actions` is a slot rather than built-in buttons so this stays a read-only card
  in demo mode and on a signed-out render; the live quick-log fills it.
*/

/** How many exercise rows fit before the card starts to dominate the grid. */
const PREVIEW_ROWS = 4;

export function TodayCard({
  today,
  planDay,
  session,
  status: statusOverride,
  actions,
}: {
  today: string;
  planDay?: WorkoutPlanDay;
  session?: WorkoutSession;
  /**
   * The dashboard's optimistic status, when it has one. Passed in rather than
   * derived so the pill moves on the tap instead of waiting for the round trip —
   * and so the pill and the buttons below it can never show different states.
   */
  status?: DayStatus;
  actions?: React.ReactNode;
}) {
  const status = statusOverride ?? dayStatus(session);
  const look = STATUS_LOOK[status];
  const label = session?.planLabel || planDay?.label || "Open session";
  const focus = session?.planFocus || planDay?.focus || "";
  const isRest = planDay?.isRestDay || status === "rest";

  // Logged exercises beat planned ones: once a session exists, the card should
  // describe the workout that happened, not the template it came from.
  const logged = session?.exercises ?? [];
  const rows = logged.length
    ? logged.map((e) => ({
        key: e.id,
        name: e.name,
        target: repRange(e.targetSets, e.targetRepsMin, e.targetRepsMax),
        detail: setSummary(e.sets),
      }))
    : (planDay?.exercises ?? []).map((e) => ({
        key: e.id,
        name: e.name,
        target: repRange(e.targetSets, e.targetRepsMin, e.targetRepsMax),
        detail: e.targetWeight ? `${e.targetWeight}kg` : "",
      }));

  const summary = session ? sessionSummary(session) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="min-w-0"
    >
      <SectionCard variant="purple" className="flex h-full min-w-0 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-fg-muted uppercase">
              Today · {WEEKDAYS_LONG[weekdayMon0(today)]}
            </p>
            <h2 className="heading-display mt-1 truncate text-2xl font-bold">{label}</h2>
            {focus && <p className="mt-0.5 truncate text-sm text-fg-secondary">{focus}</p>}
          </div>
          <span
            className="flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
            style={{ color: look.accent, background: tint(look.accent, 12) }}
          >
            <Icon name={look.icon} size={12} />
            {look.label}
          </span>
        </div>

        {summary && summary.sets > 0 && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <Stat label="sets" value={summary.sets} />
            <Stat label="kg moved" value={summary.volumeKg.toLocaleString()} />
            <Stat label="top set" value={`${summary.topSetKg}kg`} />
          </div>
        )}

        <div className="mt-4 min-w-0 flex-1">
          {rows.length ? (
            <ul className="space-y-1.5">
              {rows.slice(0, PREVIEW_ROWS).map((r) => (
                <li
                  key={r.key}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border bg-card-hover/40 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
                  <span className="shrink-0 tabular-nums text-xs text-fg-secondary">
                    {[r.target, r.detail].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
              {rows.length > PREVIEW_ROWS && (
                <li className="px-3 pt-0.5 text-xs text-fg-muted">
                  +{rows.length - PREVIEW_ROWS} more exercise{rows.length - PREVIEW_ROWS === 1 ? "" : "s"}
                </li>
              )}
            </ul>
          ) : (
            <div className="flex min-h-[76px] items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-fg-muted">
              <span className="max-w-[280px]">
                {isRest ? "Rest day — nothing scheduled. Recovery counts." : "No exercises on today's plan yet."}
              </span>
            </div>
          )}
        </div>

        {actions && <div className="mt-4">{actions}</div>}
      </SectionCard>
    </motion.div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="number-display text-lg font-bold tabular-nums">{value}</span>
      <span className="text-xs text-fg-muted">{label}</span>
    </span>
  );
}

/** "3/4 done · 85kg" — what the sets on a logged exercise actually came to. */
function setSummary(sets: { completed: boolean; weightKg?: number }[]): string {
  if (!sets.length) return "";
  const done = sets.filter((s) => s.completed).length;
  const top = sets.reduce((a, s) => Math.max(a, s.weightKg ?? 0), 0);
  return [`${done}/${sets.length} done`, top ? `${top}kg` : ""].filter(Boolean).join(" · ");
}
