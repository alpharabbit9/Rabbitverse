/*
  Shared read-path building blocks used across the per-feature data modules.

  Server-only: the getters that consume these use the cookie-bound Supabase
  server client and must only be imported from Server Components / Server Actions
  (never a "use client" module).
*/
import { DEFAULT_TARGETS } from "@/lib/targets";
import type {
  BodyMetric,
  Exercise,
  Expense,
  ExpenseCategory,
  JournalEntry,
  PlanExercise,
  Project,
  ProjectTask,
  SessionExercise,
  WorkoutLog,
  WorkoutPlanDay,
  WorkoutSession,
  WorkoutSet,
} from "@/lib/types";

/**
 * Fallback weekly spending budget, used when the user has no weekly cap of
 * their own. The real value comes from `user_profiles.settings.targets` via
 * `lib/data/targets.ts` — this is only the floor under it.
 */
export const WEEKLY_BUDGET = DEFAULT_TARGETS.weeklyExpenseCap ?? 6000;
export const HEATMAP_DAYS = 364;

// ---- row → domain shapers -------------------------------------------------

export function shapeCategories(rows: Record<string, unknown>[] | null): ExpenseCategory[] {
  return (rows ?? []).map((c) => ({
    id: String(c.id),
    name: String(c.name),
    color: String(c.color ?? "var(--accent-cyan)"),
    icon: String(c.icon ?? "Sparkles"),
    isPreset: Boolean(c.is_preset),
  }));
}

export function shapeExpenses(rows: Record<string, unknown>[] | null): Expense[] {
  return (rows ?? []).map((e) => ({
    id: String(e.id),
    date: String(e.spent_at),
    amount: Number(e.amount),
    categoryId: e.category_id ? String(e.category_id) : "",
    note: e.note ? String(e.note) : undefined,
  }));
}

export function shapeProjects(rows: Record<string, unknown>[] | null): Project[] {
  return (rows ?? []).map((p) => {
    const s = String(p.status ?? "ongoing");
    const status: Project["status"] = s === "completed" ? "completed" : s === "planned" ? "planned" : "ongoing";
    const rawTags = Array.isArray(p.tags) ? (p.tags as unknown[]).map(String) : [];
    const keyFeatures = Array.isArray(p.key_features) ? (p.key_features as unknown[]).map(String) : [];
    const problems = Array.isArray(p.problems) ? (p.problems as unknown[]).map(String) : [];
    return {
      id: String(p.id),
      name: String(p.name),
      description: p.description ? String(p.description) : undefined,
      goals: p.goals ? String(p.goals) : undefined,
      targetValue: Number(p.target_value),
      targetUnit: String(p.target_unit ?? "%"),
      current: Number(p.current_value ?? 0),
      status,
      startDate: String(p.start_date),
      targetDate: p.target_date ? String(p.target_date) : undefined,
      tags: rawTags.length ? rawTags : undefined,
      logoUrl: p.logo_url ? String(p.logo_url) : undefined,
      idea: p.idea ? String(p.idea) : undefined,
      keyFeatures: keyFeatures.length ? keyFeatures : undefined,
      problems: problems.length ? problems : undefined,
      category: p.category ? String(p.category) : undefined,
      type: p.type ? String(p.type) : undefined,
    };
  });
}

export function shapeTasks(rows: Record<string, unknown>[] | null): ProjectTask[] {
  return (rows ?? []).map((t) => ({
    id: String(t.id),
    title: String(t.title),
    done: Boolean(t.done),
    detail: t.detail ? String(t.detail) : undefined,
    source: t.source === "ai" ? "ai" as const : "manual" as const,
  }));
}

/**
 * The Workout v2 bridge: `workout_sessions` rows → the day-granular `WorkoutLog`
 * shape the shared engines (aggregate/targets/overview/profile/heatmap) expect.
 * Only a `completed` session counts as `done` — rest/skipped/in_progress do not,
 * matching the old "did you train today" semantics exactly.
 */
export function sessionsToWorkoutLogs(rows: Record<string, unknown>[] | null): WorkoutLog[] {
  return (rows ?? []).map((s) => ({
    date: String(s.session_date),
    done: String(s.status) === "completed",
    planLabel: s.plan_label_snapshot ? String(s.plan_label_snapshot) : "",
    note: s.note ? String(s.note) : undefined,
  }));
}

export function shapeBodyMetrics(rows: Record<string, unknown>[] | null): BodyMetric[] {
  return (rows ?? [])
    .filter((m) => m.weight_kg != null)
    .map((m) => ({
      date: String(m.log_date),
      weightKg: Number(m.weight_kg),
      bodyFatPct: m.body_fat_pct != null ? Number(m.body_fat_pct) : undefined,
    }));
}

/**
 * `workout_plan_days` rows, optionally carrying an embedded
 * `workout_plan_exercises` array (each joined to `exercise_library` for its
 * display name) when the caller's `select()` asked for it — see
 * `getWorkoutData`. Absent that embed, `exercises` is simply omitted.
 */
export function shapePlan(rows: Record<string, unknown>[] | null): WorkoutPlanDay[] {
  return (rows ?? [])
    .map((d) => {
      const rawExercises = d.workout_plan_exercises;
      const exercises = Array.isArray(rawExercises) ? shapePlanExercises(rawExercises as Record<string, unknown>[]) : undefined;
      return {
        id: d.id ? String(d.id) : undefined,
        planId: d.plan_id ? String(d.plan_id) : undefined,
        weekday: Number(d.weekday),
        label: String(d.label),
        focus: String(d.focus ?? ""),
        isRestDay: Boolean(d.is_rest_day),
        exercises,
      };
    })
    .sort((a, b) => a.weekday - b.weekday);
}

/** The catalogue: a global seed (`user_id` unset on the row) or a personal custom. */
export function shapeExercises(rows: Record<string, unknown>[] | null): Exercise[] {
  return (rows ?? []).map((e) => ({
    id: String(e.id),
    name: String(e.name),
    category: e.category ? String(e.category) : undefined,
    equipment: e.equipment ? String(e.equipment) : undefined,
    primaryMuscle: e.primary_muscle ? String(e.primary_muscle) : undefined,
    secondaryMuscles: Array.isArray(e.secondary_muscles) ? (e.secondary_muscles as unknown[]).map(String) : [],
    defaultRepMin: e.default_rep_min != null ? Number(e.default_rep_min) : undefined,
    defaultRepMax: e.default_rep_max != null ? Number(e.default_rep_max) : undefined,
    instructions: e.instructions ? String(e.instructions) : undefined,
    isCustom: e.user_id != null,
  }));
}

/**
 * A target exercise on a plan day. `name` resolves from the embedded
 * `exercise_library` join (aliased `exercise_library` by PostgREST) when
 * present, else falls back to the exercise id so display never breaks.
 */
export function shapePlanExercises(rows: Record<string, unknown>[] | null): PlanExercise[] {
  return (rows ?? [])
    .map((r) => {
      const lib = r.exercise_library as Record<string, unknown> | Record<string, unknown>[] | null | undefined;
      const libRow = Array.isArray(lib) ? lib[0] : lib;
      return {
        id: String(r.id),
        exerciseId: String(r.exercise_id),
        name: libRow?.name ? String(libRow.name) : String(r.exercise_id),
        sortOrder: Number(r.sort_order ?? 0),
        targetSets: r.target_sets != null ? Number(r.target_sets) : undefined,
        targetRepsMin: r.target_reps_min != null ? Number(r.target_reps_min) : undefined,
        targetRepsMax: r.target_reps_max != null ? Number(r.target_reps_max) : undefined,
        targetWeight: r.target_weight != null ? Number(r.target_weight) : undefined,
        restSeconds: r.rest_seconds != null ? Number(r.rest_seconds) : undefined,
        notes: r.notes ? String(r.notes) : undefined,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/** The sets actually performed for one session exercise. */
export function shapeSets(rows: Record<string, unknown>[] | null): WorkoutSet[] {
  return (rows ?? [])
    .map((s) => ({
      id: String(s.id),
      setNumber: Number(s.set_number),
      weightKg: s.weight_kg != null ? Number(s.weight_kg) : undefined,
      reps: s.reps != null ? Number(s.reps) : undefined,
      rpe: s.rpe != null ? Number(s.rpe) : undefined,
      completed: Boolean(s.completed),
    }))
    .sort((a, b) => a.setNumber - b.setNumber);
}

/** One exercise performed within a session, with its sets embedded when the caller asked for them. */
export function shapeSessionExercises(rows: Record<string, unknown>[] | null): SessionExercise[] {
  return (rows ?? [])
    .map((r) => ({
      id: String(r.id),
      exerciseId: r.exercise_id ? String(r.exercise_id) : undefined,
      name: String(r.exercise_name_snapshot),
      sortOrder: Number(r.sort_order ?? 0),
      targetSets: r.target_sets != null ? Number(r.target_sets) : undefined,
      targetRepsMin: r.target_reps_min != null ? Number(r.target_reps_min) : undefined,
      targetRepsMax: r.target_reps_max != null ? Number(r.target_reps_max) : undefined,
      sets: Array.isArray(r.workout_sets) ? shapeSets(r.workout_sets as Record<string, unknown>[]) : [],
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * The full training record for a day — `workout_sessions` with its exercises
 * and sets embedded. This is the rich shape the live session screen, history
 * view and analytics engine (Phases 2–4) read; `sessionsToWorkoutLogs` above
 * remains the thin bridge the shared streak/target/heatmap engines use.
 */
export function shapeSessions(rows: Record<string, unknown>[] | null): WorkoutSession[] {
  const STATUSES: WorkoutSession["status"][] = ["planned", "in_progress", "completed", "rest", "skipped"];
  return (rows ?? []).map((s) => {
    const status = STATUSES.includes(s.status as WorkoutSession["status"])
      ? (s.status as WorkoutSession["status"])
      : "in_progress";
    return {
      id: String(s.id),
      date: String(s.session_date),
      status,
      planDayId: s.plan_day_id ? String(s.plan_day_id) : undefined,
      durationSeconds: s.duration_seconds != null ? Number(s.duration_seconds) : undefined,
      energy: s.energy != null ? Number(s.energy) : undefined,
      planLabel: s.plan_label_snapshot ? String(s.plan_label_snapshot) : undefined,
      planFocus: s.plan_focus_snapshot ? String(s.plan_focus_snapshot) : undefined,
      note: s.note ? String(s.note) : undefined,
      exercises: Array.isArray(s.workout_session_exercises)
        ? shapeSessionExercises(s.workout_session_exercises as Record<string, unknown>[])
        : [],
    };
  });
}

export function shapeJournal(rows: Record<string, unknown>[] | null): JournalEntry[] {
  return (rows ?? []).map((j) => ({
    id: String(j.id),
    date: String(j.entry_date),
    mood: Math.min(5, Math.max(1, Number(j.mood))) as JournalEntry["mood"],
    body: j.body ? String(j.body) : "",
  }));
}
