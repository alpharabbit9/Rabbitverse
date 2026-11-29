/**
 * Shared plumbing for the Workout section's Server Actions.
 *
 * Deliberately NOT a `"use server"` module: every export of one of those becomes
 * a callable server-action endpoint and must be async, which `revalidateWorkout`
 * is not. Keeping the helpers here lets `actions.ts`, `plan-actions.ts` and
 * `session-actions.ts` share them without any of them leaking to the client.
 */

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** The shape every Workout action returns — errors travel as data, never thrown. */
export type LogResult = { ok: boolean; error: string | null };

export const OK: LogResult = { ok: true, error: null };

export function fail(error: string): LogResult {
  return { ok: false, error };
}

export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export type WorkoutClient = Awaited<ReturnType<typeof requireUser>>["supabase"];

/**
 * Every surface a workout write can be visible on. `date` adds that day's
 * session route — pass it whenever the write touches one specific day.
 *
 * Per-set writes deliberately do NOT call this: revalidating the dashboard on
 * every tap of a checkbox would re-run its five queries dozens of times during
 * one workout. Those revalidate their own session route only.
 */
export function revalidateWorkout(date?: string) {
  revalidatePath("/workout");
  revalidatePath("/workout/plan");
  revalidatePath("/workout/history");
  if (date) revalidatePath(`/workout/session/${date}`);
  revalidatePath("/");
}

/**
 * The user's active plan id, creating a default plan if somehow none exists.
 *
 * The middle step matters: `idx_workout_plans_one_active` is a *partial* unique
 * index, so switching plans (deactivate one, activate another) leaves a window
 * in which nobody is active. Falling straight through to an insert there would
 * hand the user a surprise second "My Plan" — so any existing plan is preferred
 * over creating one, and only a genuinely plan-less account gets a fresh row.
 */
export async function activePlanId(supabase: WorkoutClient, userId: string): Promise<string | null> {
  const { data: plan } = await supabase.from("workout_plans").select("id").eq("is_active", true).maybeSingle();
  if (plan?.id) return String(plan.id);

  const { data: fallback } = await supabase
    .from("workout_plans")
    .select("id")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (fallback?.id) return String(fallback.id);

  const { data: created } = await supabase
    .from("workout_plans")
    .insert({ user_id: userId, name: "My Plan", is_active: true })
    .select("id")
    .maybeSingle();
  return created?.id ? String(created.id) : null;
}
