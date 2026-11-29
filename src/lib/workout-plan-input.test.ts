import { describe, expect, it } from "vitest";
import { cleanText, isUuid, optionalNumber, parseRepDefaults, parseTargets, parseWeekday } from "./workout-plan-input";

/*
  The plan builder's inputs all arrive as form strings, and the columns behind
  them have no CHECK constraints beyond `weekday between 0 and 6` — so these
  bounds *are* the validation. What they mainly protect against is a raw
  Postgres error reaching a toast, and against a rep range stored backwards,
  which would silently invert `midReps` in `plannedMuscleVolume`.
*/

const RAW = { sets: "", repsMin: "", repsMax: "", weight: "", rest: "", notes: "" };

describe("optionalNumber", () => {
  it("reads a blank field as null, not as zero", () => {
    expect(optionalNumber("")).toBeNull();
    expect(optionalNumber("   ")).toBeNull();
    expect(optionalNumber(null)).toBeNull();
    expect(optionalNumber(undefined)).toBeNull();
  });

  it("keeps a real zero", () => {
    expect(optionalNumber("0")).toBe(0);
  });

  it("returns NaN for something that isn't a number", () => {
    expect(optionalNumber("eight")).toBeNaN();
  });
});

describe("cleanText", () => {
  it("collapses runs of whitespace and trims", () => {
    expect(cleanText("  Push   day \n", 40)).toBe("Push day");
  });

  it("caps at the column's length", () => {
    expect(cleanText("x".repeat(80), 40)).toHaveLength(40);
  });

  it("turns null and undefined into an empty string", () => {
    expect(cleanText(null, 10)).toBe("");
    expect(cleanText(undefined, 10)).toBe("");
  });
});

describe("isUuid", () => {
  it("accepts a real uuid in either case", () => {
    expect(isUuid("3f2504e0-4f89-11d3-9a0c-0305e82c3301")).toBe(true);
    expect(isUuid("3F2504E0-4F89-11D3-9A0C-0305E82C3301")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isUuid("demo-plan")).toBe(false);
    expect(isUuid("")).toBe(false);
    expect(isUuid(42)).toBe(false);
    expect(isUuid(null)).toBe(false);
  });
});

describe("parseWeekday", () => {
  it("accepts 0 through 6", () => {
    for (let i = 0; i <= 6; i++) expect(parseWeekday(String(i))).toEqual({ ok: true, value: i });
  });

  it("rejects out-of-range and non-integers", () => {
    for (const bad of ["7", "-1", "2.5", "", "mon"]) expect(parseWeekday(bad).ok).toBe(false);
  });
});

describe("parseTargets", () => {
  it("passes every field through when they are all blank", () => {
    const res = parseTargets(RAW);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value).toEqual({
        target_sets: null,
        target_reps_min: null,
        target_reps_max: null,
        target_weight: null,
        rest_seconds: null,
        notes: null,
      });
    }
  });

  it("keeps a valid set of targets", () => {
    const res = parseTargets({ ...RAW, sets: "4", repsMin: "5", repsMax: "8", weight: "80", rest: "90", notes: " last set to failure " });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.target_sets).toBe(4);
      expect(res.value.target_reps_min).toBe(5);
      expect(res.value.target_reps_max).toBe(8);
      expect(res.value.target_weight).toBe(80);
      expect(res.value.rest_seconds).toBe(90);
      expect(res.value.notes).toBe("last set to failure");
    }
  });

  it("rounds weight to one decimal", () => {
    const res = parseTargets({ ...RAW, weight: "80.0400001" });
    expect(res.ok && res.value.target_weight).toBe(80);
    const up = parseTargets({ ...RAW, weight: "82.55" });
    expect(up.ok && up.value.target_weight).toBe(82.6);
  });

  it("refuses a backwards rep range", () => {
    const res = parseTargets({ ...RAW, repsMin: "12", repsMax: "8" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/backwards/i);
  });

  it("allows min === max — a fixed rep target is not a backwards range", () => {
    expect(parseTargets({ ...RAW, repsMin: "5", repsMax: "5" }).ok).toBe(true);
  });

  it("holds each field to its own bounds", () => {
    expect(parseTargets({ ...RAW, sets: "0" }).ok).toBe(false);
    expect(parseTargets({ ...RAW, sets: "21" }).ok).toBe(false);
    expect(parseTargets({ ...RAW, sets: "2.5" }).ok).toBe(false);
    expect(parseTargets({ ...RAW, repsMin: "0" }).ok).toBe(false);
    expect(parseTargets({ ...RAW, repsMax: "101" }).ok).toBe(false);
    expect(parseTargets({ ...RAW, weight: "-1" }).ok).toBe(false);
    expect(parseTargets({ ...RAW, weight: "1000" }).ok).toBe(false);
    expect(parseTargets({ ...RAW, rest: "901" }).ok).toBe(false);
  });

  it("accepts the permitted edges", () => {
    expect(parseTargets({ ...RAW, sets: "1" }).ok).toBe(true);
    expect(parseTargets({ ...RAW, sets: "20" }).ok).toBe(true);
    expect(parseTargets({ ...RAW, weight: "0" }).ok).toBe(true);
    expect(parseTargets({ ...RAW, weight: "999" }).ok).toBe(true);
    expect(parseTargets({ ...RAW, rest: "0" }).ok).toBe(true);
    expect(parseTargets({ ...RAW, rest: "900" }).ok).toBe(true);
  });

  it("rejects a field that isn't a number at all", () => {
    expect(parseTargets({ ...RAW, sets: "four" }).ok).toBe(false);
    expect(parseTargets({ ...RAW, weight: "heavy" }).ok).toBe(false);
  });

  it("caps a long note rather than letting the column truncate it", () => {
    const res = parseTargets({ ...RAW, notes: "x".repeat(400) });
    expect(res.ok && res.value.notes).toHaveLength(200);
  });
});

describe("parseRepDefaults", () => {
  it("accepts a blank pair", () => {
    expect(parseRepDefaults("", "")).toEqual({ ok: true, value: { min: null, max: null } });
  });

  it("accepts a valid range and refuses a backwards one", () => {
    expect(parseRepDefaults("8", "12")).toEqual({ ok: true, value: { min: 8, max: 12 } });
    expect(parseRepDefaults("12", "8").ok).toBe(false);
  });

  it("allows only one end of the range to be set", () => {
    expect(parseRepDefaults("8", "")).toEqual({ ok: true, value: { min: 8, max: null } });
  });

  it("holds to the 1-100 rep bounds", () => {
    expect(parseRepDefaults("0", "10").ok).toBe(false);
    expect(parseRepDefaults("10", "101").ok).toBe(false);
  });
});
