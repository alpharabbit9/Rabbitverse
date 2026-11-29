"use server";

import { activePlanId, fail, OK, requireUser, revalidateWorkout, type LogResult } from "./action-helpers";
import { isMuscleKey } from "@/lib/muscles";
import { WEEKDAYS } from "@/lib/dates";
import {
  PLAN_LIMITS,
  cleanText,
  isUuid,
  parseRepDefaults,
  parseTargets,
  parseWeekday,
} from "@/lib/workout-plan-input";

/*
  Every write the `/workout/plan` builder makes.

  Split out of `actions.ts` on purpose: that file is the day-logging surface
  (`setWorkoutDay`, `logWeight`, `saveHeight`) and this one is the template
  surface. They share `action-helpers.ts` — which is deliberately not a
  `"use server"` module, so `revalidateWorkout` can be a plain function instead
  of an exported server-action endpoint.

  Two rules hold across the file:

   - **Errors travel as data.** Every action returns `LogResult`; nothing throws
     at a form. Postgres constraint messages are translated where the user could
     plausibly hit them, because "duplicate key value violates unique constraint
     idx_exercise_library_user_name" is not an error message, it is a stack trace.
   - **RLS is the real authority.** Every table here is scoped to `auth.uid()`, so
     these actions do not re-filter by `user_id` on update/delete — a row that is
     not yours simply is not there to update. `user_id` is still written on
     insert, because the NOT NULL columns require it.
*/

/** Lift the six target fields off a form so `parseTargets` stays FormData-free. */
function readRawTargets(formData: FormData) {
  return {
    sets: formData.get("target_sets"),
    repsMin: formData.get("target_reps_min"),
    repsMax: formData.get("target_reps_max"),
    weight: formData.get("target_weight"),
    rest: formData.get("rest_seconds"),
    notes: formData.get("notes"),
  };
}

// ------------------------------------------------------------------- days

/**
 * Set one weekday of the active plan: its label, focus, and whether it is a
 * rest day.
 *
 * `is_rest_day` now comes from an explicit checkbox rather than the old
 * `/\brest\b/i` test on the label. The regex quietly made "Rest-day mobility" a
 * rest day and "Recovery" not one, and it meant a day could never be *called*
 * Rest while still carrying exercises.
 *
 * Changing the plan does not rewrite history: each session freezes its label
 * into `plan_label_snapshot`, so a past Tuesday still says what you trained.
 */
export async function saveWorkoutPlanDay(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");

  const day = parseWeekday(formData.get("weekday"));
  if (!day.ok) return fail(day.error);
  const weekday = day.value;

  const label = cleanText(formData.get("label"), PLAN_LIMITS.label);
  if (!label) return fail("Give the day a name — 'Push', 'Rest', anything.");
  const focus = cleanText(formData.get("focus"), PLAN_LIMITS.focus);
  const isRestDay = formData.get("is_rest_day") === "on" || formData.get("is_rest_day") === "true";

  const planId = await activePlanId(supabase, user.id);
  if (!planId) return fail("Couldn't find your plan — try again.");

  const { error } = await supabase.from("workout_plan_days").upsert(
    { user_id: user.id, plan_id: planId, weekday, label, focus: focus || null, is_rest_day: isRestDay },
    { onConflict: "plan_id,weekday" },
  );
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

/**
 * The plan-day row for a weekday, creating it if the plan has never had one.
 *
 * This is the hazard `addPlanExercise` exists around: `workout_plan_exercises`
 * has a NOT NULL FK to `workout_plan_days`, and a freshly created plan may have
 * no row for the day you are adding to — the insert would fail on the FK. So
 * the day is upserted first, defaulting to the weekday's own name.
 */
async function ensurePlanDay(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  userId: string,
  weekday: number,
): Promise<string | null> {
  const planId = await activePlanId(supabase, userId);
  if (!planId) return null;

  const { data: existing } = await supabase
    .from("workout_plan_days")
    .select("id")
    .eq("plan_id", planId)
    .eq("weekday", weekday)
    .maybeSingle();
  if (existing?.id) return String(existing.id);

  const { data: created } = await supabase
    .from("workout_plan_days")
    .upsert(
      { user_id: userId, plan_id: planId, weekday, label: WEEKDAYS[weekday], is_rest_day: false },
      { onConflict: "plan_id,weekday" },
    )
    .select("id")
    .maybeSingle();
  return created?.id ? String(created.id) : null;
}

// -------------------------------------------------------- plan exercises

/** Append an exercise to a plan day. */
export async function addPlanExercise(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");

  const exerciseId = formData.get("exercise_id");
  if (!isUuid(exerciseId)) return fail("Pick an exercise first.");

  const targets = parseTargets(readRawTargets(formData));
  if (!targets.ok) return fail(targets.error);

  // `plan_day_id` when the day already exists, `weekday` when it might not.
  const rawDayId = formData.get("plan_day_id");
  let planDayId = isUuid(rawDayId) ? rawDayId : null;
  if (!planDayId) {
    const day = parseWeekday(formData.get("weekday"));
    if (!day.ok) return fail(day.error);
    planDayId = await ensurePlanDay(supabase, user.id, day.value);
    if (!planDayId) return fail("Couldn't find your plan — try again.");
  }

  // The library read policy returns global rows plus your own, so a hit here
  // proves the exercise is one this user is allowed to reference.
  const { data: known } = await supabase.from("exercise_library").select("id").eq("id", exerciseId).maybeSingle();
  if (!known) return fail("That exercise isn't in your library.");

  const { data: rows } = await supabase
    .from("workout_plan_exercises")
    .select("sort_order")
    .eq("plan_day_id", planDayId)
    .order("sort_order", { ascending: false })
    .limit(1);
  if ((rows?.length ?? 0) > 0 && Number(rows![0].sort_order) + 1 >= PLAN_LIMITS.rowsPerDay) {
    return fail(`That's ${PLAN_LIMITS.rowsPerDay} exercises on one day — split it across two.`);
  }
  const sortOrder = rows?.length ? Number(rows[0].sort_order) + 1 : 0;

  const { error } = await supabase.from("workout_plan_exercises").insert({
    user_id: user.id,
    plan_day_id: planDayId,
    exercise_id: exerciseId,
    sort_order: sortOrder,
    ...targets.value,
  });
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

/** Change one plan exercise's targets. */
export async function updatePlanExercise(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");

  const id = formData.get("id");
  if (!isUuid(id)) return fail("Couldn't tell which exercise to update.");

  const targets = parseTargets(readRawTargets(formData));
  if (!targets.ok) return fail(targets.error);

  const { error } = await supabase.from("workout_plan_exercises").update(targets.value).eq("id", id);
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

/** Remove one exercise from a plan day. */
export async function deletePlanExercise(id: string): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(id)) return fail("Couldn't tell which exercise to remove.");

  const { error } = await supabase.from("workout_plan_exercises").delete().eq("id", id);
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

/**
 * Persist a new order for one day's exercises.
 *
 * The payload carries `user_id`, `plan_day_id` and `exercise_id` alongside the
 * new `sort_order` because this is an upsert, and its INSERT arm has to satisfy
 * those NOT NULL columns — a partial payload fails the moment a row is not
 * matched by id, which is exactly when you least want a 500.
 */
export async function reorderPlanExercises(planDayId: string, ids: string[]): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(planDayId)) return fail("Couldn't tell which day to reorder.");
  if (!ids.length || ids.length > PLAN_LIMITS.rowsPerDay || !ids.every(isUuid)) {
    return fail("That reorder didn't look right.");
  }

  // Read the rows back rather than trusting the client for `exercise_id`: the
  // upsert would otherwise let a crafted payload repoint a row at another
  // exercise under cover of a reorder.
  const { data: existing } = await supabase
    .from("workout_plan_exercises")
    .select("id,exercise_id")
    .eq("plan_day_id", planDayId);
  const byId = new Map((existing ?? []).map((r) => [String(r.id), String(r.exercise_id)]));
  if (ids.some((id) => !byId.has(id))) return fail("That list is out of date — reload and try again.");

  const { error } = await supabase.from("workout_plan_exercises").upsert(
    ids.map((id, i) => ({
      id,
      user_id: user.id,
      plan_day_id: planDayId,
      exercise_id: byId.get(id)!,
      sort_order: i,
    })),
    { onConflict: "id" },
  );
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

// ------------------------------------------------------------------ plans

/** Create a plan and switch to it. */
export async function createPlan(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");

  const name = cleanText(formData.get("name"), PLAN_LIMITS.label);
  if (!name) return fail("Give the plan a name.");

  // Inserted inactive, then activated through `switchPlan`, so the partial
  // unique index `idx_workout_plans_one_active` is never briefly violated.
  const { data: created, error } = await supabase
    .from("workout_plans")
    .insert({ user_id: user.id, name, is_active: false })
    .select("id")
    .maybeSingle();
  if (error) return fail(error.message);
  if (!created?.id) return fail("Couldn't create that plan.");

  return switchPlan(String(created.id));
}

/** Rename a plan (and optionally re-describe it). */
export async function renamePlan(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");

  const id = formData.get("plan_id");
  if (!isUuid(id)) return fail("Couldn't tell which plan to rename.");
  const name = cleanText(formData.get("name"), PLAN_LIMITS.label);
  if (!name) return fail("Give the plan a name.");
  const description = cleanText(formData.get("description"), PLAN_LIMITS.focus);

  const { error } = await supabase
    .from("workout_plans")
    .update({ name, description: description || null, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

/**
 * Make one plan the active one.
 *
 * Deactivate-then-activate, in that order: `idx_workout_plans_one_active` is a
 * partial unique index, so activating first would collide with the plan still
 * marked active. The gap between the two writes is the window `activePlanId`'s
 * fallback exists to cover.
 */
export async function switchPlan(planId: string): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(planId)) return fail("Couldn't tell which plan to switch to.");

  const { error: clearError } = await supabase
    .from("workout_plans")
    .update({ is_active: false })
    .eq("is_active", true);
  if (clearError) return fail(clearError.message);

  const { error } = await supabase.from("workout_plans").update({ is_active: true }).eq("id", planId);
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

/**
 * Delete a plan, refusing to remove the last one.
 *
 * Days and their exercises cascade. Sessions do not: `workout_sessions.plan_day_id`
 * is `on delete set null` and every session froze its own label and focus, so
 * deleting a plan loses the template and keeps the history.
 */
export async function deletePlan(planId: string): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(planId)) return fail("Couldn't tell which plan to delete.");

  const { data: all } = await supabase.from("workout_plans").select("id,is_active");
  if ((all?.length ?? 0) <= 1) return fail("That's your only plan — rename it instead of deleting it.");

  const wasActive = all?.find((p) => String(p.id) === planId)?.is_active;

  const { error } = await supabase.from("workout_plans").delete().eq("id", planId);
  if (error) return fail(error.message);

  // Never leave the account plan-less: promote whichever plan remains.
  if (wasActive) {
    const next = (all ?? []).find((p) => String(p.id) !== planId);
    if (next) return switchPlan(String(next.id));
  }

  revalidateWorkout();
  return OK;
}

// -------------------------------------------------------- custom exercises

/** Add an exercise of the user's own to the catalogue. */
export async function createCustomExercise(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");

  const name = cleanText(formData.get("name"), PLAN_LIMITS.exerciseName);
  if (!name) return fail("Give the exercise a name.");

  const primary = cleanText(formData.get("primary_muscle"), 20).toLowerCase();
  if (!isMuscleKey(primary)) return fail("Pick which muscle it works.");

  const secondary = formData
    .getAll("secondary_muscles")
    .map((m) => String(m).trim().toLowerCase())
    .filter((m) => isMuscleKey(m) && m !== primary);

  const reps = parseRepDefaults(formData.get("default_rep_min"), formData.get("default_rep_max"));
  if (!reps.ok) return fail(reps.error);

  const { error } = await supabase.from("exercise_library").insert({
    user_id: user.id,
    name,
    category: cleanText(formData.get("category"), 20) || null,
    equipment: cleanText(formData.get("equipment"), 20) || null,
    primary_muscle: primary,
    secondary_muscles: [...new Set(secondary)],
    default_rep_min: reps.value.min,
    default_rep_max: reps.value.max,
  });
  // `idx_exercise_library_user_name` is a partial unique index on
  // (user_id, lower(name)) — the one constraint a user can hit by hand.
  if (error?.code === "23505") return fail("You already have an exercise called that.");
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

/**
 * Delete one of the user's own exercises.
 *
 * The global catalogue is not deletable — RLS only permits `auth.uid() = user_id`
 * — so a global id simply matches nothing. The caller warns about the cascade
 * into `workout_plan_exercises` before getting here; past sessions are safe,
 * since they carry `exercise_name_snapshot` rather than a live reference.
 */
export async function deleteCustomExercise(id: string): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(id)) return fail("Couldn't tell which exercise to remove.");

  const { data: own } = await supabase
    .from("exercise_library")
    .select("id")
    .eq("id", id)
    .not("user_id", "is", null)
    .maybeSingle();
  if (!own) return fail("That's a built-in exercise — it can't be deleted.");

  const { error } = await supabase.from("exercise_library").delete().eq("id", id);
  if (error) return fail(error.message);

  revalidateWorkout();
  return OK;
}

/** How many plan days reference an exercise — the number the delete warning quotes. */
export async function countPlanUses(exerciseId: string): Promise<number> {
  const { supabase, user } = await requireUser();
  if (!user || !isUuid(exerciseId)) return 0;
  const { count } = await supabase
    .from("workout_plan_exercises")
    .select("id", { count: "exact", head: true })
    .eq("exercise_id", exerciseId);
  return count ?? 0;
}
