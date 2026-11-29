"use client";

import { Icon } from "@/components/icon";
import { SectionCard } from "@/components/projects/detail/section-card";
import { tint } from "@/components/projects/card/status";
import { PlanExerciseRow } from "./plan-exercise-row";
import { WEEKDAYS_LONG } from "@/lib/dates";
import type { PlanExercise, WorkoutPlanDay } from "@/lib/types";

/*
  One of the seven day cards on `/workout/plan`.

  Presentational: it renders a day and gives 2B three slots to hang controls in
  (`action` in the header, `footer` under the rows, `renderRowAction` per row)
  rather than owning any edit state itself. All of that state lives in
  `plan-view.tsx`, because "only one day is in edit mode at a time" is a
  statement about the whole grid, not about one card.

  Today is outlined with the purple variant — the same signal the dashboard's
  hero uses, so the two pages agree about which day you are on.
*/

export function PlanDayCard({
  weekday,
  day,
  isToday,
  exercises,
  action,
  footer,
  editor,
  renderRowAction,
}: {
  weekday: number;
  day?: WorkoutPlanDay;
  isToday: boolean;
  /** Overrides `day.exercises` — lets 2B render an optimistic order. */
  exercises?: PlanExercise[];
  action?: React.ReactNode;
  footer?: React.ReactNode;
  /** When set, replaces the card's body — the label/focus/rest form. */
  editor?: React.ReactNode;
  renderRowAction?: (exercise: PlanExercise, index: number, total: number) => React.ReactNode;
}) {
  const rows = exercises ?? day?.exercises ?? [];
  const isRest = Boolean(day?.isRestDay);
  const sets = rows.reduce((a, e) => a + (e.targetSets ?? 0), 0);

  return (
    <SectionCard variant={isToday ? "purple" : "default"} className="flex h-full min-w-0 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-fg-muted uppercase">
            {WEEKDAYS_LONG[weekday]}
            {isToday && <span style={{ color: "var(--accent-purple)" }}>· today</span>}
          </p>
          <h3 className="heading-display mt-0.5 truncate text-[17px] font-semibold">
            {day?.label ?? <span className="font-normal text-fg-muted">Not set</span>}
          </h3>
          {day?.focus && <p className="mt-0.5 truncate text-xs text-fg-secondary">{day.focus}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {isRest && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase"
              style={{ color: "var(--accent-cyan)", background: tint("var(--accent-cyan)", 14) }}
            >
              Rest
            </span>
          )}
          {action}
        </div>
      </div>

      {editor ?? (
        <>
          <div className="mt-3 min-w-0 flex-1">
            {isRest && !rows.length ? (
              <p className="flex min-h-[64px] items-center justify-center rounded-xl border border-dashed border-border px-3 text-center text-xs text-fg-muted">
                Recovery day — nothing scheduled.
              </p>
            ) : rows.length ? (
              <ul className="space-y-1.5">
                {rows.map((e, i) => (
                  <PlanExerciseRow key={e.id} exercise={e} action={renderRowAction?.(e, i, rows.length)} />
                ))}
              </ul>
            ) : (
              <p className="flex min-h-[64px] items-center justify-center rounded-xl border border-dashed border-border px-3 text-center text-xs text-fg-muted">
                No exercises yet.
              </p>
            )}
          </div>

          {rows.length > 0 && (
            <p className="mt-2.5 flex items-center gap-1.5 text-[11px] tabular-nums text-fg-muted">
              <Icon name="Repeat" size={11} />
              {rows.length} exercise{rows.length === 1 ? "" : "s"}
              {sets > 0 && ` · ${sets} set${sets === 1 ? "" : "s"}`}
            </p>
          )}

          {footer && <div className="mt-3">{footer}</div>}
        </>
      )}
    </SectionCard>
  );
}
