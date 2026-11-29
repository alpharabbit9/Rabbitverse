/*
  Deterministic sample data so the UI is fully alive before Supabase is wired.
  Everything is generated from a seeded PRNG keyed on the day, so renders are
  stable. When real persistence lands, this module is swapped for Supabase
  selectors with the same shapes.
*/
import { addDays, eachDay, parseDay, todayIn, weekdayMon0 } from "./dates";
import { lifeScore, moodState, scoreLabel, type LifeSignals } from "./life-score";
import type {
  BodyMetric,
  DayActivity,
  Exercise,
  Expense,
  ExpenseCategory,
  JournalEntry,
  PlanExercise,
  Profile,
  Project,
  ProjectCommit,
  ProjectTask,
  SectionKey,
  SessionExercise,
  TimelineEvent,
  WorkoutLog,
  WorkoutPlanDay,
  WorkoutSession,
  WorkoutSet,
} from "./types";

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seedFromIso = (iso: string) => Number(iso.replace(/-/g, ""));

const TODAY = todayIn();
const YEAR_AGO = addDays(TODAY, -363);

export const profile: Profile = {
  name: "Rifat",
  level: 7,
  xp: 2450,
  xpToNext: 3300,
  streakDays: 12,
};

export const categories: ExpenseCategory[] = [
  { id: "food", name: "Food", color: "var(--accent-mint)", icon: "Utensils" },
  { id: "transport", name: "Transport", color: "var(--accent-blue)", icon: "Bus" },
  { id: "shopping", name: "Shopping", color: "var(--accent-purple)", icon: "ShoppingBag" },
  { id: "bills", name: "Bills", color: "var(--accent-gold)", icon: "ReceiptText" },
  { id: "health", name: "Health", color: "var(--accent-orange)", icon: "HeartPulse" },
  { id: "other", name: "Other", color: "var(--accent-cyan)", icon: "Sparkles" },
];

/*
  Every `current` sits on a multiple of 20% of its target. `sampleProjectDetail`
  fabricates a 5-item checklist from that percentage, and the detail page's ring
  is checklist-driven — off-boundary numbers made the list card and the detail
  ring quote two different percentages for the same project. (Live mode has no
  such gap: `recomputeProgress` writes the checklist percentage into
  `current_value` itself.)

  A few of these carry an `targetDate` (estimated finish) so the demo exercises
  the V2 target warnings: p1 is deliberately overdue, p4 behind pace, p2/p5 on
  pace, and p3/p6 have no date at all (which must produce no warning).
*/
export const projects: Project[] = [
  { id: "p1", name: "Rabbit Verse App", description: "Ship v1 of the life dashboard", targetValue: 100, targetUnit: "%", current: 60, status: "ongoing", startDate: addDays(TODAY, -40), targetDate: addDays(TODAY, -3), tags: ["Full-stack", "Web"], category: "Personal Growth", type: "Full-stack Web App", idea: "A unified life dashboard that brings goals, habits, fitness, finances and mood into one calm, private space — so progress in every area is visible at a glance instead of scattered across half a dozen apps.", goals: "Ship a genuinely useful v1 that gets opened every day: fast, private, dark-mode first, and driven by real data rather than another empty tracker.", keyFeatures: ["Unified life dashboard", "Projects with AI milestones", "Expense & budget tracking", "Workout logging", "Mental-health journal", "Mascot-driven motivation"], problems: ["Life data is scattered across disconnected apps.", "No single view of how the week is actually going.", "Generic trackers feel like a chore and get abandoned."] },
  { id: "p2", name: "Read 20 Books", description: "2026 reading goal", targetValue: 20, targetUnit: "books", current: 12, status: "ongoing", startDate: addDays(TODAY, -180), targetDate: addDays(TODAY, 185) },
  { id: "p3", name: "Learn Spanish", description: "Daily practice sessions", targetValue: 60, targetUnit: "sessions", current: 24, status: "ongoing", startDate: addDays(TODAY, -70) },
  { id: "p4", name: "Portfolio Site", description: "Personal portfolio redesign", targetValue: 100, targetUnit: "%", current: 40, status: "ongoing", startDate: addDays(TODAY, -25), targetDate: addDays(TODAY, 5), tags: ["Frontend", "Design"], category: "Design", type: "Frontend", idea: "A refreshed personal portfolio that puts the work first — fast, responsive, and easy to keep current.", goals: "Rebuild the portfolio so adding a new case study takes minutes, and the site scores top marks on performance and accessibility.", keyFeatures: ["Case-study layouts", "Dark / light theme", "MDX content", "Fast static build"], problems: ["The old site was slow and hard to update.", "Projects were buried below a long intro.", "No dark mode."] },
  { id: "p5", name: "Write 30k Words", description: "Blog + essays", targetValue: 30000, targetUnit: "words", current: 24000, status: "ongoing", startDate: addDays(TODAY, -55), targetDate: addDays(TODAY, 35) },
  { id: "p6", name: "Save ৳50k", description: "Emergency fund", targetValue: 50000, targetUnit: "৳", current: 40000, status: "ongoing", startDate: addDays(TODAY, -90) },
  { id: "p7", name: "Portfolio Photoshoot", description: "Done and delivered", targetValue: 100, targetUnit: "%", current: 100, status: "completed", startDate: addDays(TODAY, -120) },
  { id: "p8", name: "React Course", description: "Completed advanced React", targetValue: 100, targetUnit: "%", current: 100, status: "completed", startDate: addDays(TODAY, -150), tags: ["Frontend"] },
  { id: "p9", name: "ML Research Paper", description: "Exploring transformer architectures", targetValue: 100, targetUnit: "%", current: 0, status: "planned", startDate: addDays(TODAY, -2), tags: ["ML/AI", "Data"] },
];

/**
 * Deterministic demo detail (checklist + dated update-commits) for a project,
 * so the preview detail page looks alive before Supabase is wired. In live mode
 * these come from `project_tasks` / `project_logs` instead.
 */
const GENERIC_TASKS: { title: string; detail?: string }[] = [
  { title: "Define the scope & first milestone", detail: "Write down what done looks like and the first checkpoint." },
  { title: "Set up the essentials", detail: "Tooling, repo, and project structure." },
  { title: "Do the core work", detail: "Build the main feature end to end." },
  { title: "Review & refine" },
  { title: "Polish and wrap up", detail: "Fix edge cases and ship." },
];
const GENERIC_COMMITS = [
  "Kicked things off and set the direction.",
  "Solid focused session — real progress today.",
  "Cleared a tricky blocker, feeling good about it.",
  "Small steady step forward.",
  "Momentum building — logged another chunk.",
  "Refined yesterday's work, happier with it now.",
];

export function sampleProjectDetail(p: Project): { tasks: ProjectTask[]; commits: ProjectCommit[]; daysWorked: number } {
  const r = mulberry32(seedFromIso(p.startDate) + p.id.length * 97);
  const pct = Math.min(100, (p.current / Math.max(1, p.targetValue)) * 100);
  const total = GENERIC_TASKS.length;
  const doneCount = Math.round((pct / 100) * total);
  const tasks: ProjectTask[] = GENERIC_TASKS.map((t, i) => ({
    id: `${p.id}-t${i}`,
    title: t.title,
    done: i < doneCount,
    detail: t.detail,
    source: i < 3 ? "ai" as const : "manual" as const,
  }));

  const span = Math.max(1, Math.round((parseDay(TODAY).getTime() - parseDay(p.startDate).getTime()) / 86_400_000));
  const n = Math.min(6, Math.max(2, Math.round(span / 12)));
  const days = new Set<string>();
  const commits: ProjectCommit[] = [];
  for (let i = 0; i < n; i++) {
    const date = addDays(TODAY, -Math.floor(r() * span));
    if (days.has(date)) continue; // one commit per day, mirroring live behaviour
    days.add(date);
    commits.push({ id: `${p.id}-c${i}`, date, note: GENERIC_COMMITS[Math.floor(r() * GENERIC_COMMITS.length)] });
  }
  commits.sort((a, b) => (a.date < b.date ? 1 : -1));
  return { tasks, commits, daysWorked: days.size };
}

// `isRestDay` mirrors the real `workout_plan_days.is_rest_day` column. Without
// it the demo plan reported "0 rest days" and rendered its two recovery days as
// if the user had simply forgotten to add exercises.
export const workoutPlan: WorkoutPlanDay[] = [
  { weekday: 0, label: "Push", focus: "Chest · Shoulders · Triceps", isRestDay: false },
  { weekday: 1, label: "Pull", focus: "Back · Biceps", isRestDay: false },
  { weekday: 2, label: "Legs", focus: "Quads · Hamstrings · Calves", isRestDay: false },
  { weekday: 3, label: "Rest", focus: "Mobility & stretching", isRestDay: true },
  { weekday: 4, label: "Upper", focus: "Chest · Back", isRestDay: false },
  { weekday: 5, label: "Cardio", focus: "Run · Core", isRestDay: false },
  { weekday: 6, label: "Rest", focus: "Recovery walk", isRestDay: true },
];

// ---- generated series ----------------------------------------------------

function buildActivity(): DayActivity[] {
  const days = eachDay(YEAR_AGO, TODAY);
  return days.map((date, i) => {
    const r = mulberry32(seedFromIso(date));
    const recent = i > days.length - 14; // last ~2 weeks: dense (streak)
    const warmth = i / days.length; // more active recently
    const counts: Record<SectionKey, number> = {
      projects: r() < 0.35 + warmth * 0.45 || recent ? Math.floor(r() * 3) + (recent ? 1 : 0) : 0,
      workout: r() < 0.3 + warmth * 0.35 ? 1 : 0,
      expenses: r() < 0.55 + warmth * 0.3 ? Math.floor(r() * 3) + 1 : 0,
      mental: r() < 0.25 + warmth * 0.4 || recent ? 1 : 0,
    };
    return { date, counts };
  });
}

export const activity: DayActivity[] = buildActivity();

function buildExpenses(): Expense[] {
  const out: Expense[] = [];
  const days = eachDay(addDays(TODAY, -46), TODAY);
  for (const date of days) {
    const r = mulberry32(seedFromIso(date) + 7);
    const n = Math.floor(r() * 3);
    for (let k = 0; k <= n; k++) {
      const cat = categories[Math.floor(r() * categories.length)];
      const base = { food: 250, transport: 120, shopping: 900, bills: 1500, health: 600, other: 300 }[cat.id] ?? 300;
      const amount = Math.round((base * (0.5 + r())) / 10) * 10;
      out.push({ id: `${date}-${k}`, date, amount, categoryId: cat.id, note: undefined });
    }
  }
  // guarantee a "today" expense that matches the mockup vibe
  out.push({ id: `${TODAY}-lunch`, date: TODAY, amount: 450, categoryId: "food", note: "Lunch & coffee" });
  return out;
}

export const expenses: Expense[] = buildExpenses();

function buildWorkoutLogs(): WorkoutLog[] {
  return eachDay(addDays(TODAY, -34), TODAY).map((date) => {
    const wd = weekdayMon0(date);
    const plan = workoutPlan[wd];
    const r = mulberry32(seedFromIso(date) + 3);
    const isRest = plan.label === "Rest";
    const done = isRest ? false : r() < 0.82;
    return { date, done, planLabel: plan.label, note: undefined };
  });
}

export const workoutLogs: WorkoutLog[] = buildWorkoutLogs();

function buildBodyMetrics(): BodyMetric[] {
  // weekly weigh-ins, gentle downward trend
  const out: BodyMetric[] = [];
  let w = 78.5;
  for (const date of eachDay(addDays(TODAY, -84), TODAY)) {
    if (weekdayMon0(date) !== 0) continue;
    const r = mulberry32(seedFromIso(date) + 11);
    w = +(w - 0.25 + (r() - 0.5) * 0.4).toFixed(1);
    out.push({ date, weightKg: w, bodyFatPct: +(18 - (78.5 - w) * 0.3).toFixed(1) });
  }
  return out;
}

export const bodyMetrics: BodyMetric[] = buildBodyMetrics();
export const heightCm = 178;

// ---- Workout v2 demo data: exercises, plan targets, rich sessions ---------
// A small mirror of the real global catalogue seeded in `0011_workout_v2.sql`,
// so the demo pipeline exercises the same shapes (Exercise/PlanExercise/
// WorkoutSession/SessionExercise/WorkoutSet) the live app reads.

export const exerciseLibrary: Exercise[] = [
  { id: "ex-bench", name: "Barbell Bench Press", category: "compound", equipment: "barbell", primaryMuscle: "chest", secondaryMuscles: ["shoulders", "triceps"], defaultRepMin: 5, defaultRepMax: 8, isCustom: false },
  { id: "ex-incline-db", name: "Incline Dumbbell Press", category: "compound", equipment: "dumbbell", primaryMuscle: "chest", secondaryMuscles: ["shoulders", "triceps"], defaultRepMin: 8, defaultRepMax: 12, isCustom: false },
  { id: "ex-ohp", name: "Overhead Press", category: "compound", equipment: "barbell", primaryMuscle: "shoulders", secondaryMuscles: ["triceps"], defaultRepMin: 5, defaultRepMax: 8, isCustom: false },
  { id: "ex-tricep-pushdown", name: "Tricep Pushdown", category: "isolation", equipment: "cable", primaryMuscle: "triceps", secondaryMuscles: [], defaultRepMin: 10, defaultRepMax: 15, isCustom: false },
  { id: "ex-deadlift", name: "Deadlift", category: "compound", equipment: "barbell", primaryMuscle: "back", secondaryMuscles: ["hamstrings", "glutes", "forearms"], defaultRepMin: 3, defaultRepMax: 6, isCustom: false },
  { id: "ex-row", name: "Barbell Row", category: "compound", equipment: "barbell", primaryMuscle: "back", secondaryMuscles: ["biceps", "forearms"], defaultRepMin: 6, defaultRepMax: 10, isCustom: false },
  { id: "ex-pullup", name: "Pull-Up", category: "compound", equipment: "bodyweight", primaryMuscle: "back", secondaryMuscles: ["biceps", "forearms"], defaultRepMin: 5, defaultRepMax: 12, isCustom: false },
  { id: "ex-curl", name: "Barbell Curl", category: "isolation", equipment: "barbell", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], defaultRepMin: 8, defaultRepMax: 12, isCustom: false },
  { id: "ex-squat", name: "Back Squat", category: "compound", equipment: "barbell", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings", "core"], defaultRepMin: 4, defaultRepMax: 8, isCustom: false },
  { id: "ex-rdl", name: "Romanian Deadlift", category: "compound", equipment: "barbell", primaryMuscle: "hamstrings", secondaryMuscles: ["glutes", "back"], defaultRepMin: 6, defaultRepMax: 10, isCustom: false },
  { id: "ex-legpress", name: "Leg Press", category: "compound", equipment: "machine", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings"], defaultRepMin: 8, defaultRepMax: 15, isCustom: false },
  { id: "ex-calf", name: "Standing Calf Raise", category: "isolation", equipment: "machine", primaryMuscle: "calves", secondaryMuscles: [], defaultRepMin: 12, defaultRepMax: 20, isCustom: false },
  { id: "ex-plank", name: "Plank", category: "isolation", equipment: "bodyweight", primaryMuscle: "core", secondaryMuscles: [], defaultRepMin: 30, defaultRepMax: 60, isCustom: false },
];

function exerciseByName(name: string): Exercise {
  const ex = exerciseLibrary.find((e) => e.name === name);
  if (!ex) throw new Error(`sample-data: missing exercise "${name}"`);
  return ex;
}

/** [name, targetSets, repsMin, repsMax] per plan-day label. Rest days get none. */
const PLAN_TARGETS: Record<string, [string, number, number, number][]> = {
  Push: [
    ["Barbell Bench Press", 4, 5, 8],
    ["Incline Dumbbell Press", 3, 8, 12],
    ["Overhead Press", 3, 6, 10],
    ["Tricep Pushdown", 3, 10, 15],
  ],
  Pull: [
    ["Deadlift", 3, 3, 6],
    ["Barbell Row", 4, 6, 10],
    ["Pull-Up", 3, 6, 12],
    ["Barbell Curl", 3, 8, 12],
  ],
  Legs: [
    ["Back Squat", 4, 4, 8],
    ["Romanian Deadlift", 3, 6, 10],
    ["Leg Press", 3, 8, 15],
    ["Standing Calf Raise", 3, 12, 20],
  ],
  Upper: [
    ["Barbell Bench Press", 3, 6, 10],
    ["Barbell Row", 3, 6, 10],
    ["Overhead Press", 3, 6, 10],
  ],
  Cardio: [["Plank", 3, 30, 60]],
};

function planExercisesFor(label: string): PlanExercise[] {
  return (PLAN_TARGETS[label] ?? []).map(([name, sets, min, max], i) => {
    const ex = exerciseByName(name);
    return {
      id: `pe-${label}-${i}`,
      exerciseId: ex.id,
      name: ex.name,
      sortOrder: i,
      targetSets: sets,
      targetRepsMin: min,
      targetRepsMax: max,
    };
  });
}

// Attach target exercises to each demo plan day — additive (`exercises` is
// optional on WorkoutPlanDay), so nothing that already reads `workoutPlan`
// (weekday/label/focus) is affected.
for (const day of workoutPlan) day.exercises = planExercisesFor(day.label);

/**
 * The rich, per-exercise/per-set training record for the last two weeks —
 * mirrors what `getWorkoutData`'s `recentSessions` returns for a signed-in
 * user, so the demo pipeline exercises the same shapes (session screen,
 * history, analytics) that live data will once those screens are built.
 * `workoutLogs` (the day-granular bridge) remains the source of truth for
 * streaks/targets/heatmap in demo mode, unchanged.
 */
function buildSampleSessions(): WorkoutSession[] {
  return eachDay(addDays(TODAY, -13), TODAY).map((date) => {
    const wd = weekdayMon0(date);
    const plan = workoutPlan[wd];
    const log = workoutLogs.find((w) => w.date === date);
    const status: WorkoutSession["status"] = log?.done ? "completed" : plan.label === "Rest" ? "rest" : "skipped";

    const exercises: SessionExercise[] =
      status === "completed"
        ? (plan.exercises ?? []).map((pe, i) => {
            const r = mulberry32(seedFromIso(date) + 17 + i);
            const setCount = pe.targetSets ?? 3;
            const baseWeight = 40 + i * 15;
            // Bodyweight work carries reps (or held seconds) and no load, which
            // is a real shape the analytics engine handles specially — a set
            // with no weight adds 0 volume and never becomes a 1RM. Loading a
            // Plank with 47.5kg made the demo's PR shelf pure nonsense.
            const loaded = exerciseLibrary.find((e) => e.id === pe.exerciseId)?.equipment !== "bodyweight";
            const sets: WorkoutSet[] = Array.from({ length: setCount }, (_, s) => {
              const weightKg = loaded ? Math.round((baseWeight + r() * 10) / 2.5) * 2.5 : undefined;
              const repsMin = pe.targetRepsMin ?? 8;
              const repsMax = pe.targetRepsMax ?? 12;
              const reps = Math.round(repsMin + r() * (repsMax - repsMin));
              return { id: `${date}-${pe.id}-s${s}`, setNumber: s + 1, weightKg, reps, completed: true };
            });
            return {
              id: `${date}-${pe.id}`,
              exerciseId: pe.exerciseId,
              name: pe.name,
              sortOrder: i,
              targetSets: pe.targetSets,
              targetRepsMin: pe.targetRepsMin,
              targetRepsMax: pe.targetRepsMax,
              sets,
            };
          })
        : [];

    const r = mulberry32(seedFromIso(date) + 29);
    return {
      id: `session-${date}`,
      date,
      status,
      durationSeconds: status === "completed" ? Math.round((40 + r() * 30) * 60) : undefined,
      energy: status === "completed" ? Math.floor(r() * 3) + 3 : undefined,
      planLabel: plan.label,
      planFocus: plan.focus,
      exercises,
    };
  });
}

export const workoutSessions: WorkoutSession[] = buildSampleSessions();

const MOODS: JournalEntry["mood"][] = [3, 4, 4, 5, 4, 3, 5, 4];
const JOURNAL_SNIPPETS = [
  "Productive day. Shipped the dashboard shell and felt in flow.",
  "Bit tired but pushed through the workout. Proud of the streak.",
  "Spent more than planned on food. Noting it so next week is better.",
  "Great morning focus session. Energy dipped after lunch.",
  "Grateful for a calm evening. Read a chapter before bed.",
  "Rough start, but journaling helped me reset.",
];
function buildJournal(): JournalEntry[] {
  return eachDay(addDays(TODAY, -26), TODAY)
    .filter((_, i) => i % 1 === 0)
    .map((date, i) => {
      const r = mulberry32(seedFromIso(date) + 5);
      if (r() < 0.25 && date !== TODAY) return null;
      return {
        id: date,
        date,
        mood: MOODS[Math.floor(r() * MOODS.length)],
        body: JOURNAL_SNIPPETS[i % JOURNAL_SNIPPETS.length],
      };
    })
    .filter(Boolean) as JournalEntry[];
}

export const journal: JournalEntry[] = buildJournal();

export const todayTimeline: TimelineEvent[] = [
  { time: "09:00", section: "projects", title: "Project Deep Work", subtitle: "2h focused session" },
  { time: "10:30", section: "workout", title: "Workout", subtitle: "Strength training" },
  { time: "14:00", section: "expenses", title: "Expense Logged", subtitle: "৳450 · Lunch & coffee" },
  { time: "20:00", section: "mental", title: "Journal Reflection", subtitle: "Feeling optimistic" },
];

// ---- derived signals -----------------------------------------------------

export function computeSignals(): LifeSignals {
  const last7 = eachDay(addDays(TODAY, -6), TODAY);

  const ongoing = projects.filter((p) => p.status === "ongoing");
  const productivity =
    ongoing.reduce((a, p) => a + Math.min(100, (p.current / p.targetValue) * 100), 0) /
    Math.max(1, ongoing.length);

  const weekWorkouts = workoutLogs.filter((w) => last7.includes(w.date) && w.done).length;
  const fitness = Math.min(100, (weekWorkouts / 5) * 100);

  const weekSpend = expenses.filter((e) => last7.includes(e.date)).reduce((a, e) => a + e.amount, 0);
  const budget = 6000;
  const money = Math.round(Math.max(20, Math.min(100, (1 - (weekSpend - budget) / budget) * 100)));

  const recentMoods = journal.filter((j) => last7.includes(j.date));
  const avgMood = recentMoods.length ? recentMoods.reduce((a, j) => a + j.mood, 0) / recentMoods.length : 3.5;
  const mental = Math.round((avgMood / 5) * 100);

  const activeDays = last7.filter((d) => {
    const a = activity.find((x) => x.date === d);
    return a && Object.values(a.counts).some((c) => c > 0);
  }).length;
  const focus = Math.round((activeDays / 7) * 100);

  return {
    productivity: Math.round(productivity),
    fitness: Math.round(fitness),
    money,
    mental,
    focus,
    streakDays: profile.streakDays,
  };
}

export const signals = computeSignals();
export const score = lifeScore(signals);
export const scoreMeta = scoreLabel(score);
export const mood = moodState(signals, score);

/** Life Score trend — last 365 days, gently rising to the current score. */
export const lifeTrend = eachDay(addDays(TODAY, -364), TODAY).map((date, i) => {
  const r = mulberry32(seedFromIso(date) + 13);
  const ramp = 55 + (i / 364) * (score - 55);
  return { date, value: Math.round(Math.max(40, Math.min(100, ramp + (r() - 0.5) * 10))) };
});

/** Life Balance radar — you vs an ideal. */
export const lifeBalance = [
  { axis: "Productivity", you: signals.productivity, ideal: 90 },
  { axis: "Focus", you: signals.focus, ideal: 90 },
  { axis: "Fitness", you: signals.fitness, ideal: 90 },
  { axis: "Spending", you: signals.money, ideal: 90 },
  { axis: "Mental", you: signals.mental, ideal: 90 },
];

export const TODAY_ISO = TODAY;
