import { addDays } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { buildActivity, bump, type SectionCounts } from "@/lib/aggregate";
import {
  HEATMAP_DAYS,
  sessionsToWorkoutLogs,
  shapeBodyMetrics,
  shapeExercises,
  shapePlan,
  shapeSessions,
} from "@/lib/data/shared";
import type {
  BodyMetric,
  DayActivity,
  Exercise,
  WorkoutLog,
  WorkoutPlan,
  WorkoutPlanDay,
  WorkoutSession,
} from "@/lib/types";

/** How far back "recent sessions" (full exercise/set detail) reach. */
const RECENT_SESSION_DAYS = 30;

// Single unbroken string literals (not built via `+`) — Supabase's `.select()`
// parses the literal type at compile time to shape the result, and string
// concatenation widens to plain `string`, which breaks that parsing.
const PLAN_SELECT =
  "id,workout_plan_days(id,plan_id,weekday,label,focus,is_rest_day,workout_plan_exercises(id,exercise_id,sort_order,target_sets,target_reps_min,target_reps_max,target_weight,rest_seconds,notes,exercise_library(name)))";

const RECENT_SESSION_SELECT =
  "id,session_date,status,plan_day_id,started_at,completed_at,duration_seconds,plan_label_snapshot,plan_focus_snapshot,energy,note,workout_session_exercises(id,exercise_id,exercise_name_snapshot,sort_order,target_sets,target_reps_min,target_reps_max,workout_sets(id,set_number,weight_kg,reps,rpe,completed))";

// `user_id` is not cosmetic: `shapeExercises` derives `isCustom` from it, so
// dropping it would badge all ~46 global catalogue rows as personal customs.
const EXERCISE_SELECT =
  "id,user_id,name,category,equipment,primary_muscle,secondary_muscles,default_rep_min,default_rep_max,instructions";

/**
 * The exercise catalogue: the global seed plus this user's customs, in one read.
 *
 * No `user_id` filter is needed — `exercise_library`'s "read catalogue and own"
 * RLS policy already returns `user_id is null or auth.uid() = user_id`, and
 * writes are separately policed to own rows only.
 *
 * Session rows carry only `exercise_name_snapshot`, so anything that needs an
 * exercise's *muscles* (the balance radar, the plan's weekly load) joins against
 * this list by id. Fetching the catalogue once beats embedding
 * `exercise_library(...)` inside the session read, which would repeat the join
 * for every session exercise across the window.
 */
export async function getExercises(): Promise<Exercise[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("exercise_library").select(EXERCISE_SELECT).order("name");
  return shapeExercises(data);
}

// `PLAN_SELECT` plus the plan's own identity columns. Written out in full rather
// than composed from `PLAN_SELECT` for the same frozen-literal reason as above.
const PLAN_PAGE_SELECT =
  "id,name,description,is_active,workout_plan_days(id,plan_id,weekday,label,focus,is_rest_day,workout_plan_exercises(id,exercise_id,sort_order,target_sets,target_reps_min,target_reps_max,target_weight,rest_seconds,notes,exercise_library(name)))";

/**
 * The `/workout/plan` read: the template, and nothing else.
 *
 * Deliberately narrow — no sessions, no body metrics, no 364-day activity window.
 * Splitting the plan builder onto its own route is only worth doing if the route
 * stops paying for the dashboard's history, so this is exactly three queries:
 * the active plan (with its days and their target exercises embedded), the plan
 * roster for the switcher, and the exercise catalogue.
 *
 * `plans` carries every plan, not just the active one, so the switcher can list
 * them without a second round trip — and so `deletePlan` can refuse to remove
 * the last one on evidence the client already has.
 */
export async function getWorkoutPlanPage(): Promise<{
  plan: WorkoutPlan | null;
  days: WorkoutPlanDay[];
  plans: { id: string; name: string; isActive: boolean }[];
  exercises: Exercise[];
}> {
  const supabase = await createClient();
  const [{ data: planRow }, { data: roster }, exercises] = await Promise.all([
    supabase.from("workout_plans").select(PLAN_PAGE_SELECT).eq("is_active", true).maybeSingle(),
    supabase.from("workout_plans").select("id,name,is_active").order("created_at"),
    getExercises(),
  ]);

  const plan: WorkoutPlan | null = planRow
    ? {
        id: String(planRow.id),
        name: String(planRow.name),
        description: planRow.description ? String(planRow.description) : undefined,
        isActive: Boolean(planRow.is_active),
      }
    : null;

  return {
    plan,
    days: shapePlan((planRow?.workout_plan_days ?? []) as Record<string, unknown>[]),
    plans: (roster ?? []).map((p) => ({ id: String(p.id), name: String(p.name), isActive: Boolean(p.is_active) })),
    exercises,
  };
}

/**
 * The Workout section read. Training history lives in `workout_sessions` (+
 * exercises + sets); this getter exposes both:
 *
 *  - `workoutLogs` — the day-granular bridge (derived from every session over
 *    the full heatmap window) so the shared streak/target/heatmap engines keep
 *    working unchanged.
 *  - `recentSessions` — the last `RECENT_SESSION_DAYS` days with exercises and
 *    sets embedded, for the session/history screens and analytics (Phases 2–4).
 *
 * `workoutPlan[].exercises` carries each day's target exercises, resolved
 * against `exercise_library` for display names.
 */
export async function getWorkoutData(today: string): Promise<{
  workoutLogs: WorkoutLog[];
  recentSessions: WorkoutSession[];
  bodyMetrics: BodyMetric[];
  workoutPlan: WorkoutPlanDay[];
  heightCm: number | null;
  weekStart: number;
  activity: DayActivity[];
}> {
  const supabase = await createClient();
  const start = addDays(today, -HEATMAP_DAYS);
  const recentStart = addDays(today, -RECENT_SESSION_DAYS);

  // The active plan, its seven days and each day's target exercises come back
  // in one embedded read (PostgREST follows the foreign keys down three levels).
  const [{ data: planRow }, { data: sessions }, { data: recentRows }, { data: metrics }, { data: prof }] =
    await Promise.all([
      supabase.from("workout_plans").select(PLAN_SELECT).eq("is_active", true).maybeSingle(),
      supabase
        .from("workout_sessions")
        .select("session_date,status,plan_label_snapshot,note")
        .gte("session_date", start)
        .order("session_date"),
      supabase
        .from("workout_sessions")
        .select(RECENT_SESSION_SELECT)
        .gte("session_date", recentStart)
        .order("session_date", { ascending: false }),
      supabase.from("body_metrics").select("log_date,weight_kg,body_fat_pct").order("log_date"),
      supabase.from("user_profiles").select("height_cm,week_start").maybeSingle(),
    ]);

  const planDays = (planRow?.workout_plan_days ?? []) as Record<string, unknown>[];
  const workoutLogs = sessionsToWorkoutLogs(sessions);
  const byDate = new Map<string, Partial<SectionCounts>>();
  for (const w of workoutLogs) if (w.done) bump(byDate, w.date, "workout");
  return {
    workoutLogs,
    recentSessions: shapeSessions(recentRows),
    bodyMetrics: shapeBodyMetrics(metrics),
    workoutPlan: shapePlan(planDays),
    heightCm: prof?.height_cm != null ? Number(prof.height_cm) : null,
    weekStart: prof?.week_start != null ? Number(prof.week_start) : 0,
    activity: buildActivity(start, today, byDate),
  };
}
