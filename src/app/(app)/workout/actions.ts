"use server";

import { requireUser, revalidateWorkout } from "./action-helpers";
import { addDays } from "@/lib/dates";
import { currentDay } from "@/lib/session";

export type { LogResult } from "./action-helpers";
import type { LogResult } from "./action-helpers";

/**
 * Record whether a session happened as one `workout_sessions` row per day
 * (`completed` or `rest`). This is the one-tap quick log — the full "start a
 * session and log every set" flow writes the same row with exercises.
 * Defaults to today, but accepts `log_date` so the AI box can log "yesterday:
 * rest day" against the right day. Same today+yesterday window every other
 * logging action enforces.
 *
 * Deliberately a read-then-narrow-write rather than an upsert. A blind upsert on
 * `(user_id, session_date)` overwrites three things it has no business touching:
 * a live session's `status` (silently ending a workout somebody is mid-way
 * through), a past day's frozen `plan_label_snapshot`, and — on the Rest tap —
 * a real `completed_at`, which it wrote as `null`. History is the thing this
 * section exists to keep, so the quick log now only ever widens a row.
 */
export async function setWorkoutDay(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const done = formData.get("done") === "true";
  const planLabel = ((formData.get("plan_label") as string) || "").slice(0, 40) || null;

  const today = await currentDay();
  const logDate = (formData.get("log_date") as string) || today;
  if (logDate !== today && logDate !== addDays(today, -1)) {
    return { ok: false, error: "You can only log today or yesterday." };
  }

  const { data: existing } = await supabase
    .from("workout_sessions")
    .select("id,status,completed_at,plan_label_snapshot")
    .eq("session_date", logDate)
    .maybeSingle();

  const status = done ? "completed" : "rest";
  const now = new Date().toISOString();

  if (!existing) {
    const { error } = await supabase.from("workout_sessions").insert({
      user_id: user.id,
      session_date: logDate,
      status,
      plan_label_snapshot: planLabel,
      completed_at: done ? now : null,
    });
    if (error) return { ok: false, error: error.message };
  } else {
    if (existing.status === "in_progress") {
      return { ok: false, error: "There's a live session on that day — finish it from the session screen." };
    }
    const { error } = await supabase
      .from("workout_sessions")
      .update({
        status,
        // Never clear a real completion time; only stamp one that was missing.
        completed_at: done ? (existing.completed_at ?? now) : existing.completed_at,
        // The snapshot is history — fill a gap, never overwrite what was frozen.
        plan_label_snapshot: existing.plan_label_snapshot ?? planLabel,
      })
      .eq("id", existing.id);
    if (error) return { ok: false, error: error.message };
  }

  revalidateWorkout(logDate);
  return { ok: true, error: null };
}

/**
 * Log a day's body weight (and optional body-fat %) — upsert one row per day.
 * Defaults to today — the Workout page's form posts no date — but accepts
 * `log_date` so the AI box can file "yesterday I weighed 78.5kg" against the
 * right day. Same today+yesterday window every other logging action enforces.
 */
export async function logWeight(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const weight = Number(formData.get("weight"));
  if (!weight || weight <= 0) return { ok: false, error: "Enter a weight greater than 0." };
  const bfRaw = formData.get("body_fat");
  const bodyFat = bfRaw ? Number(bfRaw) : null;

  const today = await currentDay();
  const logDate = (formData.get("log_date") as string) || today;
  if (logDate !== today && logDate !== addDays(today, -1)) {
    return { ok: false, error: "You can only log today or yesterday." };
  }

  const { error } = await supabase
    .from("body_metrics")
    .upsert(
      { user_id: user.id, log_date: logDate, weight_kg: weight, body_fat_pct: bodyFat && bodyFat > 0 ? bodyFat : null },
      { onConflict: "user_id,log_date" },
    );
  if (error) return { ok: false, error: error.message };

  revalidateWorkout();
  return { ok: true, error: null };
}

/** Set the profile height (cm) — a one-time body stat that unlocks the BMI number. */
export async function saveHeight(_prev: LogResult, formData: FormData): Promise<LogResult> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const height = Number(formData.get("height"));
  if (!height || height < 50 || height > 260) return { ok: false, error: "Enter a height in cm (50–260)." };

  const { error } = await supabase.from("user_profiles").update({ height_cm: height }).eq("id", user.id);
  if (error) return { ok: false, error: error.message };

  revalidateWorkout();
  return { ok: true, error: null };
}
