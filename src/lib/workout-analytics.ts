/*
  The Workout section's compute-on-read analytics engine.

  Everything the dashboard, the session screen and the history page show about
  *performance* — volume, estimated 1RM, personal records, muscle focus,
  consistency — is derived here from rows the fetchers already loaded. Nothing is
  stored: a set is the only fact, and every number below is a view of it.

  Pure by construction. This module imports no `lib/data` and no `lib/supabase`,
  so it runs identically in a server page, a client card and a unit test.

  Three rules are baked into every function, and they are the reason the numbers
  agree across screens:

   1. **Only `completed` sets count.** A set typed into the table but never
      ticked is a plan, not a performance.
   2. **A set with no weight contributes 0 volume and no 1RM.** Cardio and Plank
      rows carry reps (or seconds) with no load; counting them as 0kg lifted is
      right, but letting them into the 1RM table would not be.
   3. **A session whose `status` is not `completed` contributes nothing** — a
      rest, skipped, planned or still-running day never moves a total.
*/

import { addDays, eachDay, shortDate, startOfWeek } from "@/lib/dates";
import { MUSCLE_KEYS, RADAR_GROUPS, emptyMuscleVolume, muscleWeights, type MuscleKey } from "@/lib/muscles";
import type { BalancePoint } from "@/components/charts/radar-balance";
import type {
  Exercise,
  PlanExercise,
  SessionExercise,
  WorkoutLog,
  WorkoutPlanDay,
  WorkoutSession,
  WorkoutSet,
} from "@/lib/types";

/** How recently a record must have been set to still wear the "New" chip. */
export const RECENT_PR_DAYS = 14;

/** A secondary muscle takes half the credit a primary one does. */
const SECONDARY_SHARE = 0.5;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// ------------------------------------------------------------------ one set

/**
 * Epley's estimate of a one-rep max: `w * (1 + reps/30)`.
 *
 * A single rep is already a 1RM, so it is returned untouched rather than being
 * inflated by the formula's `1 + 1/30`. Anything without both a load and reps
 * has no estimate at all and returns 0.
 */
export function epley1RM(weightKg?: number | null, reps?: number | null): number {
  if (!weightKg || weightKg <= 0 || !reps || reps <= 0) return 0;
  if (reps === 1) return round1(weightKg);
  return round1(weightKg * (1 + reps / 30));
}

/** Load moved by one set, in kg — 0 unless it was completed *and* loaded. */
export function setVolume(s: WorkoutSet): number {
  if (!s.completed || !s.weightKg || !s.reps) return 0;
  return s.weightKg * s.reps;
}

// -------------------------------------------------------------- one session

function completedSets(session: WorkoutSession): WorkoutSet[] {
  if (session.status !== "completed") return [];
  return session.exercises.flatMap((e) => e.sets.filter((s) => s.completed));
}

/** Total load moved in a session, in kg. */
export function sessionVolume(session: WorkoutSession): number {
  return round1(completedSets(session).reduce((a, s) => a + setVolume(s), 0));
}

export interface SessionSummary {
  /** Exercises that contributed at least one completed set. */
  exercises: number;
  sets: number;
  volumeKg: number;
  /** Heaviest single completed set. */
  topSetKg: number;
  best1RM: number;
}

export function sessionSummary(session: WorkoutSession): SessionSummary {
  const done = session.status === "completed";
  const sets = completedSets(session);
  return {
    exercises: done ? session.exercises.filter((e) => e.sets.some((s) => s.completed)).length : 0,
    sets: sets.length,
    volumeKg: round1(sets.reduce((a, s) => a + setVolume(s), 0)),
    topSetKg: sets.reduce((a, s) => Math.max(a, s.weightKg ?? 0), 0),
    best1RM: sets.reduce((a, s) => Math.max(a, epley1RM(s.weightKg, s.reps)), 0),
  };
}

// ---------------------------------------------------------------- over time

export interface VolumePoint {
  date: string;
  /** Pre-formatted for `TrendChart`, whose x-axis reads `label`. */
  label: string;
  value: number;
}

/**
 * Daily volume across `from`..`to` inclusive, **gap-filled with zeros**.
 *
 * The zeros are the point: a line chart that carries only training days draws a
 * smooth rise straight through a fortnight off, which is the opposite of the
 * truth.
 */
export function volumeSeries(sessions: WorkoutSession[], from: string, to: string): VolumePoint[] {
  const byDate = new Map<string, number>();
  for (const s of sessions) {
    if (s.date < from || s.date > to) continue;
    byDate.set(s.date, (byDate.get(s.date) ?? 0) + sessionVolume(s));
  }
  return eachDay(from, to).map((date) => ({ date, label: shortDate(date), value: round1(byDate.get(date) ?? 0) }));
}

export interface WeekSummary {
  /** Completed sessions inside the week so far. */
  sessions: number;
  volumeKg: number;
  sets: number;
  /** Logged training time, rounded to whole minutes. */
  minutes: number;
}

/** The week-to-date rollup, for a week beginning on `weekStart` (Mon=0…Sun=6). */
export function weekSummary(sessions: WorkoutSession[], today: string, weekStart = 0): WeekSummary {
  const from = startOfWeek(today, weekStart);
  const week = sessions.filter((s) => s.date >= from && s.date <= today && s.status === "completed");
  let sets = 0;
  let volumeKg = 0;
  let seconds = 0;
  for (const s of week) {
    const sum = sessionSummary(s);
    sets += sum.sets;
    volumeKg += sum.volumeKg;
    seconds += s.durationSeconds ?? 0;
  }
  return { sessions: week.length, volumeKg: round1(volumeKg), sets, minutes: Math.round(seconds / 60) };
}

export interface ConsistencyPoint {
  /** First day of the week this point covers. */
  start: string;
  label: string;
  /** Sessions completed that week. */
  value: number;
}

/**
 * Sessions per week over the last `weeks` weeks, oldest first, ending with the
 * week that contains `today`.
 *
 * Takes the day-granular `WorkoutLog[]` bridge rather than rich sessions on
 * purpose: consistency is a 26-week question and the rich window is only 30
 * days, so the thin logs are the only series long enough to answer it.
 */
export function consistency(logs: WorkoutLog[], today: string, weekStart = 0, weeks = 26): ConsistencyPoint[] {
  const thisWeek = startOfWeek(today, weekStart);
  const done = logs.filter((l) => l.done);
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(thisWeek, -(weeks - 1 - i) * 7);
    const end = addDays(start, 6);
    return { start, label: shortDate(start), value: done.filter((l) => l.date >= start && l.date <= end).length };
  });
}

// ----------------------------------------------------------------- by muscle

/**
 * Where the work actually landed, in kg per muscle.
 *
 * `workout_session_exercises` freezes only a *name*, so muscles have to be
 * looked up in the catalogue by id — hand in `byId` built from `getExercises()`.
 * An exercise that cannot be resolved (a deleted custom, a free-text row) is
 * skipped rather than guessed at: a wrong attribution is worse than a gap.
 *
 * Credit splits primary x1.0 and each secondary x0.5, then goes through
 * `muscleWeights()`, which is what expands the seed's `legs` key across
 * quads/hamstrings/glutes instead of dropping cardio on the floor.
 */
export function muscleVolume(sessions: WorkoutSession[], byId: Map<string, Exercise>): Record<MuscleKey, number> {
  const out = emptyMuscleVolume();
  for (const session of sessions) {
    if (session.status !== "completed") continue;
    for (const ex of session.exercises) {
      const meta = ex.exerciseId ? byId.get(ex.exerciseId) : undefined;
      if (!meta) continue;
      const volume = ex.sets.reduce((a, s) => a + setVolume(s), 0);
      if (volume <= 0) continue;

      const shares: Partial<Record<MuscleKey, number>>[] = [muscleWeights(meta.primaryMuscle)];
      for (const m of meta.secondaryMuscles) {
        const w = muscleWeights(m);
        for (const k of Object.keys(w) as MuscleKey[]) w[k] = (w[k] ?? 0) * SECONDARY_SHARE;
        shares.push(w);
      }
      for (const share of shares) {
        for (const k of Object.keys(share) as MuscleKey[]) out[k] += volume * (share[k] ?? 0);
      }
    }
  }
  for (const k of MUSCLE_KEYS) out[k] = round1(out[k]);
  return out;
}

/** An even split across the six axes — the dashed reference ring. */
const EVEN_SHARE = round1(100 / RADAR_GROUPS.length);

/**
 * Collapse per-muscle volume onto the radar's six axes as a **percentage of the
 * total**, so the shape reads as a split rather than as a tonnage. `ideal` is a
 * flat even split: sitting on the dashed ring means every axis got equal work.
 */
export function muscleBalance(vol: Record<MuscleKey, number>): BalancePoint[] {
  const total = MUSCLE_KEYS.reduce((a, k) => a + vol[k], 0);
  return RADAR_GROUPS.map((g) => ({
    axis: g.axis,
    you: total > 0 ? round1((g.keys.reduce((a, k) => a + vol[k], 0) / total) * 100) : 0,
    ideal: EVEN_SHARE,
  }));
}

// -------------------------------------------------------------- per exercise

export interface PersonalRecord {
  exerciseId?: string;
  name: string;
  weightKg: number;
  reps: number;
  est1RM: number;
  date: string;
  /** Set within the last `RECENT_PR_DAYS` — drives the "New" chip. */
  isRecent: boolean;
}

/**
 * The best set ever logged for each exercise, ranked by estimated 1RM.
 *
 * Ties break toward the **earliest** date: if you hit 100kg x 5 in March and
 * again in June, the record was set in March. `byId` only supplies a nicer
 * display name where the catalogue has one — the snapshot name is the fallback,
 * so a deleted custom still shows what you actually did. With no `today`, the
 * newest session in the list stands in for it, which is what a dashboard
 * rendering its own data window wants anyway.
 */
export function personalRecords(
  sessions: WorkoutSession[],
  byId?: Map<string, Exercise>,
  today?: string,
): PersonalRecord[] {
  const ref = today ?? sessions.reduce((a, s) => (s.date > a ? s.date : a), "");
  const cutoff = ref ? addDays(ref, -RECENT_PR_DAYS) : "";
  const best = new Map<string, PersonalRecord>();

  for (const session of sessions) {
    if (session.status !== "completed") continue;
    for (const ex of session.exercises) {
      const key = ex.exerciseId ?? `name:${ex.name}`;
      for (const s of ex.sets) {
        if (!s.completed || !s.weightKg || !s.reps) continue;
        const est1RM = epley1RM(s.weightKg, s.reps);
        if (est1RM <= 0) continue;
        const current = best.get(key);
        // Strictly better, or equal-but-earlier: a record belongs to the first
        // day it was reached, not the last day it was matched.
        if (current && !(est1RM > current.est1RM || (est1RM === current.est1RM && session.date < current.date))) continue;
        best.set(key, {
          exerciseId: ex.exerciseId,
          name: (ex.exerciseId && byId?.get(ex.exerciseId)?.name) || ex.name,
          weightKg: s.weightKg,
          reps: s.reps,
          est1RM,
          date: session.date,
          isRecent: Boolean(cutoff) && session.date >= cutoff,
        });
      }
    }
  }

  return [...best.values()].sort((a, b) => b.est1RM - a.est1RM || a.name.localeCompare(b.name));
}

export interface ExercisePoint {
  date: string;
  label: string;
  topSetKg: number;
  est1RM: number;
  volumeKg: number;
  sets: number;
}

/** One exercise's completed history, oldest first — the per-lift progress line. */
export function exerciseHistory(sessions: WorkoutSession[], exerciseId: string): ExercisePoint[] {
  const out: ExercisePoint[] = [];
  for (const session of sessions) {
    if (session.status !== "completed") continue;
    for (const ex of session.exercises) {
      if (ex.exerciseId !== exerciseId) continue;
      const sets = ex.sets.filter((s) => s.completed);
      if (!sets.length) continue;
      out.push({
        date: session.date,
        label: shortDate(session.date),
        topSetKg: sets.reduce((a, s) => Math.max(a, s.weightKg ?? 0), 0),
        est1RM: sets.reduce((a, s) => Math.max(a, epley1RM(s.weightKg, s.reps)), 0),
        volumeKg: round1(sets.reduce((a, s) => a + setVolume(s), 0)),
        sets: sets.length,
      });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

/**
 * The last time each exercise was trained *strictly before* `before` — the
 * "Last time: 80kg x 8" hint the session screen puts under every exercise.
 * Keyed by exercise id; rows without one cannot be matched to today's plan and
 * are left out.
 */
export function lastPerformance(sessions: WorkoutSession[], before: string): Map<string, SessionExercise> {
  const out = new Map<string, SessionExercise>();
  const seen = new Map<string, string>();
  for (const session of sessions) {
    if (session.status !== "completed" || session.date >= before) continue;
    for (const ex of session.exercises) {
      if (!ex.exerciseId || !ex.sets.some((s) => s.completed)) continue;
      const at = seen.get(ex.exerciseId);
      if (at && at >= session.date) continue;
      seen.set(ex.exerciseId, session.date);
      out.set(ex.exerciseId, ex);
    }
  }
  return out;
}

// ------------------------------------------------------------ the plan side

/** Reps assumed when neither the plan nor the catalogue suggests a range. */
const FALLBACK_REPS = 8;

export interface PlannedLoad {
  volume: Record<MuscleKey, number>;
  /**
   * What the numbers are counted in. `kg` whenever the plan sets at least one
   * target weight; `sets` otherwise — see the note below.
   */
  unit: "kg" | "sets";
  /** Planned working sets per week, across the whole plan. */
  totalSets: number;
  /** Exercises carrying a target across all non-rest days. */
  totalExercises: number;
  restDays: number;
}

/**
 * What a *plan* asks of each muscle in a week — the template's own shape, before
 * anything is logged. Same attribution as `muscleVolume` (primary x1.0, each
 * secondary x0.5, `muscleWeights()` expanding `legs`), so the planned radar and
 * the performed radar are directly comparable.
 *
 * **Two units, on purpose.** The natural measure is tonnage —
 * `sets x mid-reps x target weight` — but `target_weight` is optional and the
 * seeded default plan sets none, which would render every axis at zero and read
 * as a broken chart on a brand-new account. So when no exercise anywhere in the
 * plan carries a weight, this counts **planned sets** instead, which is the unit
 * a split is usually judged in anyway ("how many sets per muscle per week"). The
 * caller shows `unit` so the axis is never ambiguous.
 */
export function plannedMuscleVolume(days: WorkoutPlanDay[], byId: Map<string, Exercise>): PlannedLoad {
  const active = days.filter((d) => !d.isRestDay);
  const unit: "kg" | "sets" = active.some((d) => (d.exercises ?? []).some((e) => (e.targetWeight ?? 0) > 0))
    ? "kg"
    : "sets";

  const out = emptyMuscleVolume();
  let totalSets = 0;
  let totalExercises = 0;

  for (const day of active) {
    for (const ex of day.exercises ?? []) {
      const meta = byId.get(ex.exerciseId);
      const sets = ex.targetSets ?? 0;
      totalExercises += 1;
      totalSets += sets;
      if (!meta || sets <= 0) continue;

      const load = unit === "kg" ? sets * midReps(ex, meta) * (ex.targetWeight ?? 0) : sets;
      if (load <= 0) continue;

      const shares: Partial<Record<MuscleKey, number>>[] = [muscleWeights(meta.primaryMuscle)];
      for (const m of meta.secondaryMuscles) {
        const w = muscleWeights(m);
        for (const k of Object.keys(w) as MuscleKey[]) w[k] = (w[k] ?? 0) * SECONDARY_SHARE;
        shares.push(w);
      }
      for (const share of shares) {
        for (const k of Object.keys(share) as MuscleKey[]) out[k] += load * (share[k] ?? 0);
      }
    }
  }

  for (const k of MUSCLE_KEYS) out[k] = round1(out[k]);
  return { volume: out, unit, totalSets, totalExercises, restDays: days.length - active.length };
}

/** The middle of a rep range: the plan's own, else the catalogue's default. */
function midReps(ex: PlanExercise, meta: Exercise): number {
  const min = ex.targetRepsMin ?? meta.defaultRepMin;
  const max = ex.targetRepsMax ?? meta.defaultRepMax;
  if (min && max) return (min + max) / 2;
  return min ?? max ?? FALLBACK_REPS;
}
