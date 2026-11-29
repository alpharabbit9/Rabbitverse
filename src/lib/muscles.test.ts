import { describe, expect, it } from "vitest";
import { MUSCLE_KEYS, RADAR_GROUPS, emptyMuscleVolume, isMuscleKey, muscleWeights } from "./muscles";

/*
  The point of these: `exercise_library` stores muscles as free text, and the
  0011 seed quietly uses a twelfth key — `legs` — for its three cardio rows, in
  `primary_muscle` AND (on Rowing Machine) in `secondary_muscles`. If that key
  fell through unhandled, a cardio-heavy week would silently vanish from the
  muscle radar instead of showing up as leg work.
*/

describe("isMuscleKey", () => {
  it("accepts every documented key", () => {
    for (const k of MUSCLE_KEYS) expect(isMuscleKey(k)).toBe(true);
  });

  it("is case- and whitespace-insensitive", () => {
    expect(isMuscleKey(" Chest ")).toBe(true);
    expect(isMuscleKey("QUADS")).toBe(true);
  });

  it("rejects the seed's `legs` key, junk and non-strings", () => {
    expect(isMuscleKey("legs")).toBe(false); // handled by muscleWeights, not a real bucket
    expect(isMuscleKey("abs")).toBe(false);
    expect(isMuscleKey(null)).toBe(false);
    expect(isMuscleKey(7)).toBe(false);
  });
});

describe("muscleWeights", () => {
  it("gives a known key its whole weight", () => {
    expect(muscleWeights("chest")).toEqual({ chest: 1 });
  });

  it("expands the seed's `legs` across the three leg groups, summing to 1", () => {
    const w = muscleWeights("legs");
    expect(Object.keys(w).sort()).toEqual(["glutes", "hamstrings", "quads"]);
    const total = Object.values(w).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 10);
    expect(w.quads).toBeCloseTo(1 / 3, 10);
  });

  it("contributes nothing for missing or unrecognised values", () => {
    expect(muscleWeights(null)).toEqual({});
    expect(muscleWeights(undefined)).toEqual({});
    expect(muscleWeights("")).toEqual({});
    expect(muscleWeights("neck")).toEqual({});
  });
});

describe("emptyMuscleVolume", () => {
  it("zeroes every key and nothing else", () => {
    const v = emptyMuscleVolume();
    expect(Object.keys(v).sort()).toEqual([...MUSCLE_KEYS].sort());
    expect(Object.values(v).every((n) => n === 0)).toBe(true);
  });

  it("hands back a fresh object each call", () => {
    const a = emptyMuscleVolume();
    a.chest = 5;
    expect(emptyMuscleVolume().chest).toBe(0);
  });
});

describe("RADAR_GROUPS", () => {
  it("covers all eleven keys exactly once across six axes", () => {
    expect(RADAR_GROUPS).toHaveLength(6);
    const flat = RADAR_GROUPS.flatMap((g) => g.keys);
    expect(flat).toHaveLength(MUSCLE_KEYS.length);
    expect([...flat].sort()).toEqual([...MUSCLE_KEYS].sort());
  });
});
