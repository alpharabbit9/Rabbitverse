/**
 * The fixed muscle vocabulary the Workout section reasons about.
 *
 * `exercise_library.primary_muscle` and `.secondary_muscles` are free `text` in
 * the database (and stay plain `string` on the `Exercise` type — `shapeExercises`
 * and `sample-data.ts` both write raw strings, and narrowing the type would force
 * casts through both). This module is the single normalization seam between that
 * loose storage and every consumer that needs a fixed set of buckets: the muscle
 * radar, the plan's weekly-load chart, the history month split.
 *
 * One wrinkle to know about: `0011_workout_v2.sql` seeds three cardio rows
 * (Running, Cycling, Rowing Machine) with the muscle key `legs`, which is NOT one
 * of the eleven documented keys — and Rowing Machine carries it in
 * `secondary_muscles` too. Rather than special-case it at every call site,
 * `muscleWeights()` expands `legs` across the three leg groups.
 */

export type MuscleKey =
  | "chest"
  | "back"
  | "shoulders"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves"
  | "biceps"
  | "triceps"
  | "core"
  | "forearms";

/** Every key, in a stable display order (push → pull → legs → arms → trunk). */
export const MUSCLE_KEYS: MuscleKey[] = [
  "chest",
  "shoulders",
  "triceps",
  "back",
  "biceps",
  "forearms",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
  "core",
];

export const MUSCLE_LABELS: Record<MuscleKey, string> = {
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  quads: "Quads",
  hamstrings: "Hamstrings",
  glutes: "Glutes",
  calves: "Calves",
  biceps: "Biceps",
  triceps: "Triceps",
  core: "Core",
  forearms: "Forearms",
};

const KEY_SET = new Set<string>(MUSCLE_KEYS);

export function isMuscleKey(value: unknown): value is MuscleKey {
  return typeof value === "string" && KEY_SET.has(value.trim().toLowerCase());
}

/** The three groups `legs` stands in for, each taking an equal share. */
const LEGS_EXPANSION: MuscleKey[] = ["quads", "hamstrings", "glutes"];

/**
 * Normalize one raw muscle string into weighted buckets that sum to 1 (or to 0
 * when the value is missing or unrecognised, so an unknown tag quietly
 * contributes nothing rather than skewing a chart).
 */
export function muscleWeights(raw: string | null | undefined): Partial<Record<MuscleKey, number>> {
  if (!raw) return {};
  const key = raw.trim().toLowerCase();

  if (isMuscleKey(key)) return { [key]: 1 } as Partial<Record<MuscleKey, number>>;

  if (key === "legs") {
    const share = 1 / LEGS_EXPANSION.length;
    return Object.fromEntries(LEGS_EXPANSION.map((k) => [k, share])) as Partial<Record<MuscleKey, number>>;
  }

  return {};
}

/** A zeroed bucket for every key — the accumulator every roll-up starts from. */
export function emptyMuscleVolume(): Record<MuscleKey, number> {
  return Object.fromEntries(MUSCLE_KEYS.map((k) => [k, 0])) as Record<MuscleKey, number>;
}

/**
 * The six axes of the muscle-balance radar. Eleven keys is too many for
 * `RadarBalance` to label legibly at 320px, so they collapse into the six groups
 * a training split actually thinks in.
 */
export const RADAR_GROUPS: { axis: string; keys: MuscleKey[] }[] = [
  { axis: "Push", keys: ["chest", "triceps", "shoulders"] },
  { axis: "Pull", keys: ["back", "biceps"] },
  { axis: "Legs", keys: ["quads", "hamstrings"] },
  { axis: "Glutes", keys: ["glutes", "calves"] },
  { axis: "Core", keys: ["core"] },
  { axis: "Grip", keys: ["forearms"] },
];
