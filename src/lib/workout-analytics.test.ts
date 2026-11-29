import { describe, expect, it } from "vitest";
import {
  consistency,
  epley1RM,
  exerciseHistory,
  lastPerformance,
  muscleBalance,
  muscleVolume,
  personalRecords,
  plannedMuscleVolume,
  sessionSummary,
  sessionVolume,
  setVolume,
  volumeSeries,
  weekSummary,
} from "./workout-analytics";
import type { Exercise, PlanExercise, WorkoutLog, WorkoutPlanDay, WorkoutSession, WorkoutSet } from "./types";

/*
  These lock the three rules the whole Workout section's numbers rest on: only
  completed sets count, an unloaded set is 0kg and never a 1RM, and a session
  that isn't `completed` contributes nothing. Everything downstream (the KPI
  strip, the radar, the PR shelf, the history rollup) is a view of these, so a
  regression here shows up as four screens quietly disagreeing.
*/

let seq = 0;
function set(partial: Partial<WorkoutSet> = {}): WorkoutSet {
  seq += 1;
  return { id: `s${seq}`, setNumber: partial.setNumber ?? seq, completed: true, ...partial };
}

function session(date: string, exercises: WorkoutSession["exercises"], extra: Partial<WorkoutSession> = {}): WorkoutSession {
  return { id: `sess-${date}`, date, status: "completed", exercises, ...extra };
}

function exercise(exerciseId: string, name: string, sets: WorkoutSet[], sortOrder = 0) {
  return { id: `se-${exerciseId}-${sortOrder}`, exerciseId, name, sortOrder, sets };
}

function libEntry(id: string, primaryMuscle: string, secondaryMuscles: string[] = []): Exercise {
  return { id, name: id, primaryMuscle, secondaryMuscles, isCustom: false };
}

describe("epley1RM", () => {
  it("returns the weight untouched for a single rep", () => {
    expect(epley1RM(100, 1)).toBe(100);
  });

  it("applies w * (1 + reps/30), to one decimal", () => {
    expect(epley1RM(100, 5)).toBe(116.7);
    expect(epley1RM(60, 10)).toBe(80);
  });

  it("is 0 without both a load and reps", () => {
    expect(epley1RM(0, 10)).toBe(0);
    expect(epley1RM(100, 0)).toBe(0);
    expect(epley1RM(undefined, 8)).toBe(0);
    expect(epley1RM(80, undefined)).toBe(0);
    expect(epley1RM(null, null)).toBe(0);
  });
});

describe("setVolume", () => {
  it("multiplies weight by reps for a completed set", () => {
    expect(setVolume(set({ weightKg: 80, reps: 8 }))).toBe(640);
  });

  it("ignores a set that was never ticked", () => {
    expect(setVolume(set({ weightKg: 80, reps: 8, completed: false }))).toBe(0);
  });

  it("is 0 for a bodyweight/cardio set with no load", () => {
    expect(setVolume(set({ reps: 45 }))).toBe(0);
  });
});

describe("sessionVolume / sessionSummary", () => {
  const s = session("2026-09-01", [
    exercise("bench", "Bench Press", [
      set({ weightKg: 80, reps: 8 }),
      set({ weightKg: 85, reps: 5 }),
      set({ weightKg: 85, reps: 5, completed: false }), // typed in, never done
    ]),
    exercise("plank", "Plank", [set({ reps: 60 })], 1),
  ]);

  it("sums only completed, loaded sets", () => {
    expect(sessionVolume(s)).toBe(80 * 8 + 85 * 5);
  });

  it("summarises exercises, sets, top set and best 1RM", () => {
    const sum = sessionSummary(s);
    // Plank counts as an exercise performed (a completed set) but adds no load.
    expect(sum.exercises).toBe(2);
    expect(sum.sets).toBe(3);
    expect(sum.volumeKg).toBe(1065);
    expect(sum.topSetKg).toBe(85);
    // The best *estimated* 1RM is not always the heaviest set: 80x8 (101.3)
    // beats the 85x5 top set (99.2), which is exactly why the two are separate
    // numbers on the summary rail.
    expect(sum.best1RM).toBe(epley1RM(80, 8));
    expect(sum.best1RM).toBeGreaterThan(epley1RM(85, 5));
  });

  it("counts nothing for a session that is not completed", () => {
    const rest = session("2026-09-02", [exercise("bench", "Bench Press", [set({ weightKg: 100, reps: 5 })])], {
      status: "in_progress",
    });
    expect(sessionVolume(rest)).toBe(0);
    expect(sessionSummary(rest)).toEqual({ exercises: 0, sets: 0, volumeKg: 0, topSetKg: 0, best1RM: 0 });
  });

  it("handles an empty session without dividing by anything", () => {
    const empty = session("2026-09-03", []);
    expect(sessionVolume(empty)).toBe(0);
    expect(sessionSummary(empty).sets).toBe(0);
  });
});

describe("volumeSeries", () => {
  const sessions = [
    session("2026-09-01", [exercise("bench", "Bench", [set({ weightKg: 50, reps: 10 })])]),
    session("2026-09-04", [exercise("bench", "Bench", [set({ weightKg: 60, reps: 10 })])]),
  ];

  it("fills the gap days with zeros rather than skipping them", () => {
    const series = volumeSeries(sessions, "2026-09-01", "2026-09-05");
    expect(series).toHaveLength(5);
    expect(series.map((p) => p.value)).toEqual([500, 0, 0, 600, 0]);
  });

  it("excludes sessions outside the window", () => {
    const series = volumeSeries(sessions, "2026-09-02", "2026-09-03");
    expect(series.map((p) => p.value)).toEqual([0, 0]);
  });

  it("labels every point for the trend chart", () => {
    expect(volumeSeries(sessions, "2026-09-01", "2026-09-01")[0].label).toBe("Sep 1");
  });
});

describe("weekSummary", () => {
  const sessions = [
    session("2026-09-07", [exercise("a", "A", [set({ weightKg: 100, reps: 5 })])], { durationSeconds: 3600 }), // Mon
    session("2026-09-09", [exercise("a", "A", [set({ weightKg: 100, reps: 5 })])], { durationSeconds: 1800 }), // Wed
    session("2026-09-05", [exercise("a", "A", [set({ weightKg: 100, reps: 5 })])], { durationSeconds: 3600 }), // Sat before
    session("2026-09-08", [exercise("a", "A", [set({ weightKg: 100, reps: 5 })])], { status: "rest" }),
  ];

  it("counts the Monday-start week to date", () => {
    expect(weekSummary(sessions, "2026-09-09", 0)).toEqual({ sessions: 2, volumeKg: 1000, sets: 2, minutes: 90 });
  });

  it("moves the window when the week starts on Saturday", () => {
    // weekStart 5 = Saturday, so 2026-09-05 joins the week and the total grows.
    expect(weekSummary(sessions, "2026-09-09", 5)).toEqual({ sessions: 3, volumeKg: 1500, sets: 3, minutes: 150 });
  });
});

describe("consistency", () => {
  const logs: WorkoutLog[] = [
    { date: "2026-09-07", done: true, planLabel: "Push" },
    { date: "2026-09-09", done: true, planLabel: "Pull" },
    { date: "2026-09-08", done: false, planLabel: "Rest" },
    { date: "2026-09-05", done: true, planLabel: "Legs" },
  ];

  it("returns one point per week, oldest first, ending on today's week", () => {
    const points = consistency(logs, "2026-09-09", 0, 3);
    expect(points).toHaveLength(3);
    expect(points.map((p) => p.start)).toEqual(["2026-08-24", "2026-08-31", "2026-09-07"]);
    expect(points.map((p) => p.value)).toEqual([0, 1, 2]);
  });

  it("shifts the week boundary for a Saturday-start week", () => {
    const points = consistency(logs, "2026-09-09", 5, 2);
    // Sat 5 Sep starts the current week, so all three completed days land in it.
    expect(points.map((p) => p.start)).toEqual(["2026-08-29", "2026-09-05"]);
    expect(points.map((p) => p.value)).toEqual([0, 3]);
  });
});

describe("muscleVolume", () => {
  const byId = new Map<string, Exercise>([
    ["bench", libEntry("bench", "chest", ["shoulders", "triceps"])],
    ["run", libEntry("run", "legs")],
    ["row", libEntry("row", "back", ["legs"])],
  ]);

  it("credits the primary muscle in full and each secondary at half", () => {
    const vol = muscleVolume([session("2026-09-01", [exercise("bench", "Bench", [set({ weightKg: 100, reps: 10 })])])], byId);
    expect(vol.chest).toBe(1000);
    expect(vol.shoulders).toBe(500);
    expect(vol.triceps).toBe(500);
  });

  it("spreads the seed's `legs` primary across the three leg groups", () => {
    const vol = muscleVolume([session("2026-09-01", [exercise("run", "Running", [set({ weightKg: 30, reps: 10 })])])], byId);
    expect(vol.quads).toBeCloseTo(100, 1);
    expect(vol.hamstrings).toBeCloseTo(100, 1);
    expect(vol.glutes).toBeCloseTo(100, 1);
  });

  it("spreads `legs` in secondary position at half credit too", () => {
    const vol = muscleVolume([session("2026-09-01", [exercise("row", "Row", [set({ weightKg: 60, reps: 10 })])])], byId);
    expect(vol.back).toBe(600);
    expect(vol.quads).toBeCloseTo(100, 1); // 600 * 0.5 / 3
  });

  it("skips an exercise the catalogue cannot resolve", () => {
    const vol = muscleVolume([session("2026-09-01", [exercise("ghost", "Deleted", [set({ weightKg: 100, reps: 10 })])])], byId);
    expect(Object.values(vol).every((v) => v === 0)).toBe(true);
  });

  it("ignores non-completed sessions and unticked sets", () => {
    const skipped = session("2026-09-02", [exercise("bench", "Bench", [set({ weightKg: 100, reps: 10 })])], { status: "skipped" });
    const untick = session("2026-09-03", [exercise("bench", "Bench", [set({ weightKg: 100, reps: 10, completed: false })])]);
    const vol = muscleVolume([skipped, untick], byId);
    expect(vol.chest).toBe(0);
  });
});

describe("muscleBalance", () => {
  const byId = new Map<string, Exercise>([["bench", libEntry("bench", "chest")], ["squat", libEntry("squat", "quads")]]);

  it("returns the six radar axes as percentages of total volume", () => {
    const vol = muscleVolume(
      [
        session("2026-09-01", [exercise("bench", "Bench", [set({ weightKg: 100, reps: 10 })])]),
        session("2026-09-02", [exercise("squat", "Squat", [set({ weightKg: 100, reps: 10 })])]),
      ],
      byId,
    );
    const balance = muscleBalance(vol);
    expect(balance.map((b) => b.axis)).toEqual(["Push", "Pull", "Legs", "Glutes", "Core", "Grip"]);
    expect(balance[0].you).toBe(50);
    expect(balance[2].you).toBe(50);
    expect(balance[1].you).toBe(0);
  });

  it("is all zeros — not NaN — with no volume at all", () => {
    const balance = muscleBalance(muscleVolume([], byId));
    expect(balance.every((b) => b.you === 0)).toBe(true);
    expect(balance.every((b) => b.ideal > 0)).toBe(true);
  });
});

describe("personalRecords", () => {
  const sessions = [
    session("2026-06-01", [exercise("bench", "Bench Press", [set({ weightKg: 100, reps: 5 })])]),
    session("2026-09-01", [exercise("bench", "Bench Press", [set({ weightKg: 100, reps: 5 })])]), // ties, later
    session("2026-09-05", [exercise("squat", "Back Squat", [set({ weightKg: 140, reps: 3 })])]),
    session("2026-09-06", [exercise("plank", "Plank", [set({ reps: 60 })])]), // no load, no record
  ];

  it("keeps one record per exercise, ranked by estimated 1RM", () => {
    const prs = personalRecords(sessions, undefined, "2026-09-09");
    expect(prs.map((p) => p.exerciseId)).toEqual(["squat", "bench"]);
  });

  it("breaks a tie toward the earliest date the record was reached", () => {
    const prs = personalRecords(sessions, undefined, "2026-09-09");
    expect(prs.find((p) => p.exerciseId === "bench")?.date).toBe("2026-06-01");
  });

  it("flags only records set within the last 14 days", () => {
    const prs = personalRecords(sessions, undefined, "2026-09-09");
    expect(prs.find((p) => p.exerciseId === "squat")?.isRecent).toBe(true);
    expect(prs.find((p) => p.exerciseId === "bench")?.isRecent).toBe(false);
  });

  it("leaves out unloaded work entirely", () => {
    const prs = personalRecords(sessions, undefined, "2026-09-09");
    expect(prs.some((p) => p.exerciseId === "plank")).toBe(false);
  });

  it("prefers the catalogue's current name over the frozen snapshot", () => {
    const byId = new Map<string, Exercise>([["bench", { ...libEntry("bench", "chest"), name: "Barbell Bench Press" }]]);
    const prs = personalRecords(sessions, byId, "2026-09-09");
    expect(prs.find((p) => p.exerciseId === "bench")?.name).toBe("Barbell Bench Press");
  });

  it("falls back to the newest session date when no `today` is given", () => {
    const prs = personalRecords(sessions);
    expect(prs.find((p) => p.exerciseId === "squat")?.isRecent).toBe(true);
  });
});

describe("exerciseHistory", () => {
  const sessions = [
    session("2026-09-05", [exercise("bench", "Bench", [set({ weightKg: 90, reps: 5 }), set({ weightKg: 85, reps: 8 })])]),
    session("2026-09-01", [exercise("bench", "Bench", [set({ weightKg: 80, reps: 8 })])]),
    session("2026-09-03", [exercise("squat", "Squat", [set({ weightKg: 120, reps: 5 })])]),
  ];

  it("returns only that exercise, oldest first, with per-day bests", () => {
    const history = exerciseHistory(sessions, "bench");
    expect(history.map((p) => p.date)).toEqual(["2026-09-01", "2026-09-05"]);
    expect(history[1].topSetKg).toBe(90);
    expect(history[1].volumeKg).toBe(90 * 5 + 85 * 8);
    expect(history[1].sets).toBe(2);
  });

  it("is empty for an exercise that was never trained", () => {
    expect(exerciseHistory(sessions, "deadlift")).toEqual([]);
  });
});

describe("lastPerformance", () => {
  const sessions = [
    session("2026-09-01", [exercise("bench", "Bench", [set({ weightKg: 80, reps: 8 })])]),
    session("2026-09-05", [exercise("bench", "Bench", [set({ weightKg: 85, reps: 8 })])]),
    session("2026-09-08", [exercise("bench", "Bench", [set({ weightKg: 90, reps: 8 })])]),
  ];

  it("picks the most recent completed session strictly before the date", () => {
    const map = lastPerformance(sessions, "2026-09-08");
    expect(map.get("bench")?.sets[0].weightKg).toBe(85);
  });

  it("is empty when there is no prior history", () => {
    expect(lastPerformance(sessions, "2026-09-01").size).toBe(0);
  });

  it("ignores a session with nothing actually completed", () => {
    const withEmpty = [...sessions, session("2026-09-07", [exercise("bench", "Bench", [set({ weightKg: 200, reps: 1, completed: false })])])];
    expect(lastPerformance(withEmpty, "2026-09-08").get("bench")?.sets[0].weightKg).toBe(85);
  });
});

describe("plannedMuscleVolume", () => {
  const byId = new Map<string, Exercise>([
    ["bench", libEntry("bench", "chest", ["triceps"])],
    ["squat", libEntry("squat", "quads")],
    ["run", libEntry("run", "legs")],
  ]);

  function planDay(weekday: number, exercises: PlanExercise[], isRestDay = false): WorkoutPlanDay {
    return { weekday, label: isRestDay ? "Rest" : "Day", focus: "", isRestDay, exercises };
  }
  function planEx(id: string, exerciseId: string, extra: Partial<PlanExercise> = {}): PlanExercise {
    return { id, exerciseId, name: exerciseId, sortOrder: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 10, ...extra };
  }

  it("counts sets-per-muscle when the plan sets no target weights", () => {
    const days = [planDay(0, [planEx("a", "bench")]), planDay(1, [planEx("b", "squat")])];
    const res = plannedMuscleVolume(days, byId);
    expect(res.unit).toBe("sets");
    expect(res.totalSets).toBe(8);
    expect(res.volume.chest).toBe(4);
    expect(res.volume.triceps).toBe(2); // secondary at half credit
    expect(res.volume.quads).toBe(4);
  });

  it("switches to tonnage as soon as one target weight exists", () => {
    const days = [planDay(0, [planEx("a", "bench", { targetWeight: 100 })])];
    const res = plannedMuscleVolume(days, byId);
    expect(res.unit).toBe("kg");
    // 4 sets x mid-reps 8 x 100kg
    expect(res.volume.chest).toBe(3200);
    expect(res.volume.triceps).toBe(1600);
  });

  it("uses the catalogue's default rep range when the plan sets none", () => {
    const meta = new Map<string, Exercise>([
      ["bench", { ...libEntry("bench", "chest"), defaultRepMin: 4, defaultRepMax: 6 }],
    ]);
    const days = [
      planDay(0, [planEx("a", "bench", { targetRepsMin: undefined, targetRepsMax: undefined, targetWeight: 100 })]),
    ];
    // 4 sets x mid-reps 5 x 100kg
    expect(plannedMuscleVolume(days, meta).volume.chest).toBe(2000);
  });

  it("skips rest days and counts them", () => {
    const days = [
      planDay(0, [planEx("a", "bench")]),
      planDay(1, [], true),
      planDay(2, [], true),
    ];
    const res = plannedMuscleVolume(days, byId);
    expect(res.restDays).toBe(2);
    expect(res.totalExercises).toBe(1);
  });

  it("spreads a cardio `legs` primary across the three leg groups", () => {
    const res = plannedMuscleVolume([planDay(0, [planEx("a", "run", { targetSets: 3 })])], byId);
    expect(res.volume.quads).toBeCloseTo(1, 1);
    expect(res.volume.hamstrings).toBeCloseTo(1, 1);
    expect(res.volume.glutes).toBeCloseTo(1, 1);
  });

  it("is all zeros for an empty plan rather than NaN", () => {
    const res = plannedMuscleVolume([], byId);
    expect(res.totalSets).toBe(0);
    expect(Object.values(res.volume).every((v) => v === 0)).toBe(true);
  });
});
