"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { Panel } from "@/components/dashboard/panel";
import { SectionCard } from "@/components/projects/detail/section-card";
import { RadarBalance } from "@/components/charts/radar-balance";
import { PlanDayCard } from "@/components/workout/plan-day-card";
import { ExerciseLibraryCard } from "@/components/workout/exercise-library-card";
import { muscleBalance, plannedMuscleVolume } from "@/lib/workout-analytics";
import { weekOrder, weekdayMon0 } from "@/lib/dates";
import type { Exercise, WorkoutPlan, WorkoutPlanDay } from "@/lib/types";

/*
  `/workout/plan` — the template, on its own route.

  Two rows. Row A is the project-detail hero+rail shell reused verbatim (a wide
  header beside a fixed-width card), because "one big thing plus one summary" is
  the same shape here as there. Row B is the seven days plus the library: eight
  cards, which lands as exactly 4x2 at `xl` and 2x4 at `sm`. At `lg` that would
  be 3+3+2 with a hole in the last row, so the library takes `lg:col-span-2` to
  fill it — one intentional span, and still no row-spans anywhere.

  Days render in `weekOrder(weekStart)`. The underlying weekday numbers never
  move: `week_start` rotates the display only, so a Saturday-start user sees
  their week in their order while every stored row keeps Mon=0.
*/

export function PlanView({
  plan,
  days,
  exercises,
  today,
  weekStart = 0,
  headerAction,
  libraryAction,
  renderDay,
  renderLibraryRow,
}: {
  plan: WorkoutPlan | null;
  days: WorkoutPlanDay[];
  exercises: Exercise[];
  today: string;
  weekStart?: number;
  /** The plan switcher — 2B. */
  headerAction?: React.ReactNode;
  /** The "New exercise" button — 2B. */
  libraryAction?: React.ReactNode;
  /** Wraps each day card so 2B can hang edit state on it without forking this file. */
  renderDay?: (weekday: number, day: WorkoutPlanDay | undefined, isToday: boolean) => React.ReactNode;
  renderLibraryRow?: (exercise: Exercise) => React.ReactNode;
}) {
  const byWeekday = useMemo(() => new Map(days.map((d) => [d.weekday, d])), [days]);
  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  const planned = useMemo(() => plannedMuscleVolume(days, byId), [days, byId]);
  const balance = useMemo(() => muscleBalance(planned.volume), [planned]);
  const todayWeekday = weekdayMon0(today);

  return (
    <div className="space-y-5 md:space-y-6 lg:space-y-8">
      <Link
        href="/workout"
        className="inline-flex items-center gap-1.5 text-sm text-fg-secondary transition-colors hover:text-fg"
      >
        <Icon name="ChevronLeft" size={16} />
        Workout
      </Link>

      {/* Row A — plan header beside the weekly load. */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_clamp(300px,26vw,360px)] lg:gap-6">
        <SectionCard variant="purple" className="flex min-w-0 flex-col justify-between p-5">
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium tracking-wide text-fg-muted uppercase">Weekly plan</p>
                <h1 className="heading-display mt-1 truncate text-2xl font-bold">{plan?.name ?? "No plan yet"}</h1>
              </div>
              {headerAction}
            </div>
            <p className="mt-1.5 text-sm text-fg-secondary">
              {plan?.description || "Your training template — seven days, edited once and followed all week."}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
            <Metric label="training days" value={plan ? 7 - planned.restDays : 0} />
            <Metric label="exercises" value={planned.totalExercises} />
            <Metric label="sets / week" value={planned.totalSets} />
            <Metric label="rest days" value={planned.restDays} />
          </div>
        </SectionCard>

        <Panel
          title="Weekly Load"
          subtitle={planned.unit === "kg" ? "Planned tonnage per muscle group" : "Planned sets per muscle group"}
        >
          {planned.totalSets > 0 ? (
            <RadarBalance data={balance} height={220} />
          ) : (
            <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-fg-muted">
              <span className="max-w-[220px]">Add exercises to your days and this shows how the week is balanced.</span>
            </div>
          )}
        </Panel>
      </div>

      {/* Row B — the seven days, then the library. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {weekOrder(weekStart).map((weekday) => {
          const day = byWeekday.get(weekday);
          const isToday = weekday === todayWeekday;
          return (
            <div key={weekday} className="col-span-1 min-w-0">
              {renderDay?.(weekday, day, isToday) ?? (
                <PlanDayCard weekday={weekday} day={day} isToday={isToday} />
              )}
            </div>
          );
        })}

        <Panel className="col-span-1 min-w-0 sm:col-span-2 lg:col-span-2 xl:col-span-1">
          <ExerciseLibraryCard exercises={exercises} action={libraryAction} renderRowAction={renderLibraryRow} />
        </Panel>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <p className="flex items-baseline gap-1.5">
      <span className="number-display text-xl font-bold tabular-nums">{value}</span>
      <span className="text-xs text-fg-muted">{label}</span>
    </p>
  );
}
