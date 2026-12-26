"use client";

import { useMemo, useOptimistic } from "react";
import Link from "next/link";
import { addDays, shortDate, weekdayMon0 } from "@/lib/dates";
import { bmiFrom } from "@/lib/health";
import { rangeStart, sliceRange } from "@/lib/range";
import {
  muscleBalance,
  muscleVolume,
  personalRecords,
  volumeSeries,
  weekSummary,
} from "@/lib/workout-analytics";
import type { TargetStatus } from "@/lib/targets";
import type { BodyMetric, DayActivity, Exercise, WorkoutLog, WorkoutPlanDay, WorkoutSession } from "@/lib/types";
import { PageGuide } from "@/components/guide/page-guide";
import { LOOK, TargetWarnings } from "@/components/dashboard/target-warning";
import { Panel } from "@/components/dashboard/panel";
import { StatCard } from "@/components/dashboard/stat-card";
import { ActivityHeatmap } from "@/components/dashboard/activity-heatmap";
import { TrendChart } from "@/components/charts/trend-chart";
import { MascotMoment } from "@/components/mascot/moment";
import { Icon } from "@/components/icon";
import { RangeToggle, useRange } from "@/components/ui/range-toggle";
import { TodayCard } from "@/components/workout/today-card";
import { WeekStrip } from "@/components/workout/week-strip";
import { SessionRow } from "@/components/workout/session-row";
import { PrShelf } from "@/components/workout/pr-shelf";
import { MuscleBalanceCard } from "@/components/workout/muscle-balance-card";
import { dayStatus, type DayStatus } from "@/components/workout/session-status";
import { BodyStatsQuickLog, TodayQuickLog } from "./quick-log";

/*
  The Workout bento.

  Three rows, and the grid is deliberately plain: `grid-cols-*` + `col-span-*`
  only, no `row-span` and no `auto-rows` anywhere. Row spans break the moment one
  card grows — a plan day with nine exercises, a session with twelve — and mean
  nothing at 428px where every card is full width. Paired cards are height-matched
  instead (`height={240}` on both charts in row B), and list cards cap themselves
  with `max-h-… overflow-y-auto`.

  `xl:grid-cols-12` is the one new tier: an 8/4 and a 7/5 split cannot be spelled
  in the repo's existing `lg:grid-cols-4` ceiling. `lg` stays at 6 because the
  `lg:pl-72` sidebar leaves only a ~656px well there.

  All the arithmetic is client-side, matching `expenses-view.tsx`: the fetchers
  already load a full window, so changing the range is a slice, not a round trip.
*/

/** How far back the rich session window reaches — mirrors `RECENT_SESSION_DAYS`. */
const RICH_DAYS = 30;

/** Days of body-weight history the "vs" delta on the KPI card compares against. */
const WEIGHT_DELTA_DAYS = 30;

/** Sessions listed in B7 before the card starts scrolling. */
const RECENT_ROWS = 5;

export function WorkoutDashboard({
  today,
  weekStart = 0,
  workoutLogs,
  recentSessions,
  bodyMetrics,
  workoutPlan,
  exercises,
  heightCm,
  activity,
  statuses = [],
  weeklyTarget,
  canLog = false,
}: {
  today: string;
  weekStart?: number;
  workoutLogs: WorkoutLog[];
  recentSessions: WorkoutSession[];
  bodyMetrics: BodyMetric[];
  workoutPlan: WorkoutPlanDay[];
  exercises: Exercise[];
  heightCm: number | null;
  activity: DayActivity[];
  statuses?: TargetStatus[];
  weeklyTarget?: number | null;
  /**
   * Signed-in only. Demo mode renders the identical bento with no write
   * controls, so nothing here has to branch on `isSupabaseConfigured`.
   */
  canLog?: boolean;
}) {
  const [range, setRange] = useRange();

  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const week = weekSummary(recentSessions, today, weekStart);
  const paceStatus = statuses.find((s) => s.id === "workout-week");
  const todaySession = recentSessions.find((s) => s.date === today);
  const todayPlan = workoutPlan.find((d) => d.weekday === weekdayMon0(today));

  // Owned here, not in the form: the hero's status pill and the done/rest
  // buttons are separate components, and a tap has to move both at once or the
  // card spends the round trip contradicting itself.
  const [todayStatus, setTodayStatus] = useOptimistic<DayStatus>(dayStatus(todaySession));

  // The rich window is 30 days, so the volume trend is clamped to it: slicing a
  // 90d range out of 30 days of data would draw two months of honest-looking
  // zeros. The heatmap below still carries the full year from the thin logs.
  const volumeFrom = maxDay(rangeStart(today, range), addDays(today, -(RICH_DAYS - 1)));
  const volume = volumeSeries(recentSessions, volumeFrom, today);
  const volumeSpark = volumeSeries(recentSessions, addDays(today, -(RICH_DAYS - 1)), today).map((p) => p.value);

  const completedSessions = recentSessions.filter((s) => s.status === "completed");
  const balance = useMemo(
    () => muscleBalance(muscleVolume(recentSessions, byId)),
    [recentSessions, byId],
  );
  const records = useMemo(() => personalRecords(recentSessions, byId, today), [recentSessions, byId, today]);

  const latest = bodyMetrics[bodyMetrics.length - 1];
  const bmi = bmiFrom(latest?.weightKg, heightCm);
  const weightTrend = sliceRange(bodyMetrics, today, range).map((m) => ({ label: shortDate(m.date), value: m.weightKg }));
  const weightDelta = deltaVs(bodyMetrics, today, WEIGHT_DELTA_DAYS);

  const weekLabel = weeklyTarget ? `${week.sessions} / ${weeklyTarget}` : `${week.sessions}x`;
  const weekProgress = weeklyTarget ? (week.sessions / weeklyTarget) * 100 : undefined;

  // Sorted here rather than trusted from the fetcher: `getWorkoutData` returns
  // descending but `sample-data` builds ascending, and a card that silently
  // depends on one of those shows the *oldest* five sessions in demo mode.
  const recent = recentSessions
    .filter((s) => s.date <= today)
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, RECENT_ROWS);

  return (
    <div className="space-y-6 sm:space-y-7">
      <header>
        <h1 className="heading-display text-2xl font-bold">Workout</h1>
        <p className="mt-1 text-sm text-fg-secondary">
          {week.sessions} session{week.sessions === 1 ? "" : "s"} this week
          {week.volumeKg > 0 ? ` · ${week.volumeKg.toLocaleString()}kg moved` : ""}
        </p>
      </header>

      <PageGuide page="workout" />

      <TargetWarnings statuses={statuses} />

      {/* Row A — the KPI strip, 2-up on a phone and 4-up from `lg`, the same
          shape Expenses and Overview use so section headers line up across tabs. */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          index={0}
          icon="Flame"
          label="This week"
          accent="var(--accent-mint)"
          value={weekLabel}
          toneLabel={paceStatus?.label}
          toneColor={paceStatus ? LOOK[paceStatus.level].accent : undefined}
          progress={weekProgress}
        />
        <StatCard
          index={1}
          icon="Weight"
          label="Volume"
          accent="var(--accent-purple)"
          value={week.volumeKg > 0 ? compactKg(week.volumeKg) : "—"}
          toneLabel={week.sets ? `${week.sets} sets` : "No sets logged"}
          toneColor="var(--fg-secondary)"
          spark={volumeSpark.some((v) => v > 0) ? { data: volumeSpark, color: "var(--accent-purple)" } : undefined}
        />
        <StatCard
          index={2}
          icon="Activity"
          label="Body weight"
          accent="var(--accent-blue)"
          value={latest ? `${latest.weightKg}kg` : "—"}
          toneLabel={latest?.bodyFatPct ? `Body fat ${latest.bodyFatPct}%` : "Log to track"}
          toneColor="var(--fg-secondary)"
          delta={weightDelta}
        />
        <StatCard
          index={3}
          icon="HeartPulse"
          label="BMI"
          accent="var(--accent-cyan)"
          value={bmi?.value ?? "—"}
          toneLabel={bmi?.label ?? "Add weight & height"}
          toneColor={bmi?.accent ?? "var(--fg-muted)"}
        />
      </div>

      {/* Row B — the bento. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6 xl:grid-cols-12 xl:gap-6">
        <div className="col-span-1 min-w-0 sm:col-span-2 lg:col-span-4 xl:col-span-8">
          <TodayCard
            today={today}
            planDay={todayPlan}
            session={todaySession}
            status={todayStatus}
            actions={
              canLog ? (
                <TodayQuickLog
                  planLabel={todaySession?.planLabel || todayPlan?.label || "workout"}
                  status={todayStatus}
                  onOptimistic={setTodayStatus}
                />
              ) : undefined
            }
          />
        </div>

        <Panel
          title="This week"
          subtitle="Your split, in your week order"
          className="col-span-1 sm:col-span-2 lg:col-span-2 xl:col-span-4"
          action={
            <Link href="/workout/plan" className="inline-flex items-center gap-1 transition-colors hover:text-fg">
              Edit plan
              <Icon name="ChevronRight" size={13} />
            </Link>
          }
        >
          <WeekStrip today={today} weekStart={weekStart} logs={workoutLogs} sessions={recentSessions} plan={workoutPlan} />
        </Panel>

        <Panel
          title="Volume Trend"
          subtitle={`Load moved per day · last ${daysIn(volumeFrom, today)} days`}
          className="col-span-1 sm:col-span-2 lg:col-span-4 xl:col-span-7"
          action={<RangeToggle value={range} onChange={setRange} />}
        >
          {volumeSpark.some((v) => v > 0) ? (
            <TrendChart data={volume} color="var(--accent-purple)" height={240} suffix="kg" />
          ) : (
            <EmptyChart height={240} label="Log a session with weights and your volume trend starts here." />
          )}
        </Panel>

        <Panel
          title="Muscle Balance"
          subtitle="Share of load, last 30 days"
          className="col-span-1 sm:col-span-2 lg:col-span-2 xl:col-span-5"
        >
          <MuscleBalanceCard data={balance} sessionCount={completedSessions.length} height={240} />
        </Panel>

        <Panel
          title="Weight & BMI"
          subtitle={bmi ? bmi.label : "Add your height to unlock BMI"}
          className="col-span-1 sm:col-span-1 lg:col-span-3 xl:col-span-5"
        >
          {weightTrend.length > 1 ? (
            <TrendChart data={weightTrend} color="var(--accent-blue)" height={200} suffix="kg" />
          ) : (
            <EmptyChart height={200} label="Log your weight a few times to see the trend build." />
          )}
          {canLog && (
            <div className="mt-4 border-t border-border pt-4">
              <BodyStatsQuickLog latestWeight={latest?.weightKg} heightCm={heightCm} />
            </div>
          )}
        </Panel>

        <Panel
          title="Personal Records"
          subtitle="Best estimated 1RM per lift"
          className="col-span-1 sm:col-span-1 lg:col-span-3 xl:col-span-4"
        >
          <div className="max-h-[260px] overflow-y-auto">
            <PrShelf records={records} />
          </div>
        </Panel>

        <Panel
          title="Recent Sessions"
          subtitle="The last few days you trained"
          className="col-span-1 sm:col-span-2 lg:col-span-6 xl:col-span-3"
        >
          {recent.length ? (
            <ul className="max-h-[280px] space-y-2 overflow-y-auto">
              {recent.map((s) => (
                <SessionRow key={s.id} session={s} />
              ))}
            </ul>
          ) : (
            <div className="flex min-h-[120px] items-center justify-center gap-4 rounded-xl border border-dashed border-border px-4 text-center text-sm text-fg-muted">
              <MascotMoment state="sleeping" size={92} />
              <span className="max-w-[200px]">Nothing logged in the last 30 days.</span>
            </div>
          )}
        </Panel>
      </div>

      {/* Row C — the full year, from the thin day-granular bridge. */}
      <Panel title="Workout Activity" subtitle="Every day you trained">
        <ActivityHeatmap activity={activity} section="workout" today={today} />
      </Panel>
    </div>
  );
}

function EmptyChart({ label, height }: { label: string; height: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-fg-muted"
      style={{ height }}
    >
      <span className="max-w-[220px]">{label}</span>
    </div>
  );
}

/**
 * Weekly tonnage runs to five figures fast, and a 2-up KPI tile at 428px leaves
 * the number about 82px once the sparkline has its 68px — where "22,210kg"
 * wants 110 and gets truncated. Tonnes above 1000kg keep it inside the tile
 * without dropping to a smaller type size than the three tiles beside it.
 */
function compactKg(kg: number): string {
  return kg >= 1000 ? `${(kg / 1000).toFixed(1)}t` : `${Math.round(kg)}kg`;
}

/** The later of two ISO days — ISO strings compare correctly as strings. */
function maxDay(a: string, b: string): string {
  return a > b ? a : b;
}

function daysIn(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
}

/**
 * Body weight now versus roughly `days` ago. Down is good here, so `good` is
 * inverted relative to the card's default reading of an upward arrow.
 */
function deltaVs(metrics: BodyMetric[], today: string, days: number) {
  const latest = metrics[metrics.length - 1];
  if (!latest) return undefined;
  const cutoff = addDays(today, -days);
  const older = [...metrics].reverse().find((m) => m.date <= cutoff);
  if (!older || older.date === latest.date) return undefined;
  const diff = +(latest.weightKg - older.weightKg).toFixed(1);
  if (diff === 0) return undefined;
  return {
    dir: diff > 0 ? ("up" as const) : ("down" as const),
    text: `${Math.abs(diff)}kg`,
    good: diff < 0,
  };
}
