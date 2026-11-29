"use client";

import { Icon } from "@/components/icon";
import { repRange } from "./session-status";
import type { PlanExercise } from "@/lib/types";

/*
  One target exercise on a plan day: `Barbell Bench Press · 4 x 5-8 · 80kg`.

  The targets sit on their own line below the name rather than beside it. At
  428px a day card is the full column width minus padding, and "Romanian
  Deadlift" plus "3 x 6-10 · 60kg · 90s" on one line truncates one or the other
  every time — the name is what you scan for, so it keeps the full width.

  `action` is a slot: read-only in 2A, the move/edit/delete controls in 2B.
*/

export function PlanExerciseRow({ exercise, action }: { exercise: PlanExercise; action?: React.ReactNode }) {
  const target = repRange(exercise.targetSets, exercise.targetRepsMin, exercise.targetRepsMax);
  const meta = [
    target,
    exercise.targetWeight ? `${exercise.targetWeight}kg` : "",
    exercise.restSeconds ? `${exercise.restSeconds}s rest` : "",
  ].filter(Boolean);

  return (
    <li className="flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-card-hover/30 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{exercise.name}</p>
        {meta.length > 0 && <p className="mt-0.5 truncate text-xs tabular-nums text-fg-secondary">{meta.join(" · ")}</p>}
        {exercise.notes && (
          <p className="mt-0.5 flex items-start gap-1 truncate text-xs text-fg-muted">
            <Icon name="PenLine" size={11} className="mt-0.5 shrink-0" />
            {exercise.notes}
          </p>
        )}
      </div>
      {action}
    </li>
  );
}
