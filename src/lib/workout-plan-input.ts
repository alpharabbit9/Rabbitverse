/*
  Validation for everything the plan builder writes.

  It lives here rather than inside `plan-actions.ts` for a hard reason, not a
  stylistic one: **every export of a `"use server"` module becomes a callable
  server-action endpoint and must be async**, so a synchronous validator cannot
  live there — and an un-exported one cannot be unit-tested. Pulling the pure
  half out gives the bounds their own tests and leaves the action file as thin
  glue over Supabase.

  Every function returns a result rather than throwing, and every message is
  written to be shown to a person: the failure mode this replaces is a raw
  Postgres constraint string arriving in a toast.
*/

export const PLAN_LIMITS = {
  label: 40,
  focus: 80,
  notes: 200,
  exerciseName: 60,
  /** More than this on one day is a data-entry accident, not a workout. */
  rowsPerDay: 30,
  sets: { min: 1, max: 20 },
  reps: { min: 1, max: 100 },
  weight: { min: 0, max: 999 },
  rest: { min: 0, max: 900 },
} as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** Collapse whitespace, trim, and cap — the shape every text column is stored in. */
export function cleanText(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/**
 * A numeric field that may legitimately be blank.
 * `null` = the user left it empty; `NaN` = they typed something that isn't a number.
 */
export function optionalNumber(value: unknown): number | null | typeof NaN {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export interface TargetColumns {
  target_sets: number | null;
  target_reps_min: number | null;
  target_reps_max: number | null;
  target_weight: number | null;
  rest_seconds: number | null;
  notes: string | null;
}

export interface RawTargets {
  sets: unknown;
  repsMin: unknown;
  repsMax: unknown;
  weight: unknown;
  rest: unknown;
  notes: unknown;
}

function intInRange(n: number, lo: number, hi: number): boolean {
  return Number.isInteger(n) && n >= lo && n <= hi;
}

/** The six target columns shared by adding and editing a plan exercise. */
export function parseTargets(raw: RawTargets): Parsed<TargetColumns> {
  const sets = optionalNumber(raw.sets);
  const repsMin = optionalNumber(raw.repsMin);
  const repsMax = optionalNumber(raw.repsMax);
  const weight = optionalNumber(raw.weight);
  const rest = optionalNumber(raw.rest);

  const { sets: S, reps: R, weight: W, rest: T } = PLAN_LIMITS;

  if (sets !== null && !intInRange(sets, S.min, S.max)) return err(`Sets should be between ${S.min} and ${S.max}.`);
  if (repsMin !== null && !intInRange(repsMin, R.min, R.max)) return err(`Reps should be between ${R.min} and ${R.max}.`);
  if (repsMax !== null && !intInRange(repsMax, R.min, R.max)) return err(`Reps should be between ${R.min} and ${R.max}.`);
  if (repsMin !== null && repsMax !== null && repsMin > repsMax) {
    return err("The rep range runs backwards — min is above max.");
  }
  if (weight !== null && (!Number.isFinite(weight) || weight < W.min || weight > W.max)) {
    return err(`Weight should be between ${W.min} and ${W.max}kg.`);
  }
  if (rest !== null && !intInRange(rest, T.min, T.max)) {
    return err(`Rest should be between ${T.min} and ${T.max} seconds.`);
  }

  return {
    ok: true,
    value: {
      target_sets: sets,
      target_reps_min: repsMin,
      target_reps_max: repsMax,
      // One decimal is all `target_weight` is ever displayed to, and it keeps a
      // fat-fingered 80.0000001 out of the column.
      target_weight: weight === null ? null : Math.round(weight * 10) / 10,
      rest_seconds: rest,
      notes: cleanText(raw.notes, PLAN_LIMITS.notes) || null,
    },
  };
}

/** The optional default rep range on a custom exercise. */
export function parseRepDefaults(min: unknown, max: unknown): Parsed<{ min: number | null; max: number | null }> {
  const lo = optionalNumber(min);
  const hi = optionalNumber(max);
  const { reps: R } = PLAN_LIMITS;
  if (lo !== null && !intInRange(lo, R.min, R.max)) return err(`Reps should be between ${R.min} and ${R.max}.`);
  if (hi !== null && !intInRange(hi, R.min, R.max)) return err(`Reps should be between ${R.min} and ${R.max}.`);
  if (lo !== null && hi !== null && lo > hi) return err("The rep range runs backwards — min is above max.");
  return { ok: true, value: { min: lo, max: hi } };
}

/**
 * A weekday index as stored: absolute Mon=0 … Sun=6.
 *
 * The blank check is load-bearing, not defensive noise: `Number("")` and
 * `Number(null)` are both **0**, so a form that lost its `weekday` field would
 * otherwise validate cleanly and quietly write to Monday.
 */
export function parseWeekday(value: unknown): Parsed<number> {
  if (value === null || value === undefined || String(value).trim() === "") return err("Which day?");
  const n = Number(value);
  return intInRange(n, 0, 6) ? { ok: true, value: n } : err("Which day?");
}

function err(error: string): { ok: false; error: string } {
  return { ok: false, error };
}
