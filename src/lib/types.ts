/* Core domain types for Rabbit Verse. */

export type SectionKey = "projects" | "workout" | "expenses" | "mental";

export const SECTIONS: SectionKey[] = ["projects", "workout", "expenses", "mental"];

export interface Profile {
  name: string;
  level: number;
  xp: number;
  xpToNext: number;
  streakDays: number;
}

export interface ProjectTask {
  id: string;
  title: string;
  done: boolean;
  detail?: string;
  source?: "manual" | "ai";
}

/** A dated progress update — the app's "commit". One per day per project. */
export interface ProjectCommit {
  id: string;
  date: string; // yyyy-mm-dd
  note: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  goals?: string; // longer "why / vision" for the project — the "Goals" card
  targetValue: number;
  targetUnit: string; // "%", "sessions", "words", …
  current: number;
  status: "planned" | "ongoing" | "completed";
  startDate: string;
  targetDate?: string;
  tags?: string[];
  tasks?: ProjectTask[]; // milestone checklist; when present, drives progress %
  commits?: ProjectCommit[]; // dated written updates (detail view only)
  daysWorked?: number; // distinct days an update was logged
  // ---- AI blueprint (set on create; shown on the detail page) --------------
  logoUrl?: string; // uploaded project logo, else a monogram is drawn
  idea?: string; // AI-distilled one-paragraph idea — the header's blurb
  keyFeatures?: string[]; // "Key Features" card
  problems?: string[]; // "Problems We Solve" card
  category?: string; // free label, e.g. "Personal Growth" — header meta
  type?: string; // free label, e.g. "Full-stack Web App" — header meta
}

export interface ExpenseCategory {
  id: string;
  name: string;
  color: string; // css var or hex
  icon: string; // lucide icon name
  /** Seeded on signup. Presets can be renamed/recoloured but never deleted. */
  isPreset?: boolean;
}

export interface Expense {
  id: string;
  date: string;
  amount: number;
  categoryId: string;
  note?: string;
}

export interface WorkoutPlanDay {
  id?: string;
  planId?: string;
  weekday: number; // Mon=0 … Sun=6 (absolute; week_start only rotates display)
  label: string;
  focus: string;
  isRestDay?: boolean;
  /** Target exercises for this day, when the fetcher embedded them. */
  exercises?: PlanExercise[];
}

/**
 * The day-granular bridge shape the shared engines (aggregate/targets/overview/
 * profile) consume. In Workout v2 it is *derived* from `workout_sessions` via
 * `sessionsToWorkoutLogs` — `done` is true only for a `completed` session — so
 * those engines keep working without knowing about the richer model below.
 */
export interface WorkoutLog {
  date: string;
  done: boolean;
  planLabel: string;
  note?: string;
}

export interface BodyMetric {
  date: string;
  weightKg: number;
  bodyFatPct?: number;
}

// ---- Workout v2: the rich Plan → Session → Performance model --------------

/** A catalogue entry — a global seed (`user_id` unset) or a personal custom. */
export interface Exercise {
  id: string;
  name: string;
  category?: string; // 'compound' | 'isolation' | 'cardio' | free label
  equipment?: string; // 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | …
  primaryMuscle?: string; // one of the fixed muscle keys
  secondaryMuscles: string[];
  defaultRepMin?: number;
  defaultRepMax?: number;
  instructions?: string;
  isCustom: boolean; // true when the user owns it (had a user_id)
}

export interface WorkoutPlan {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

/** A target exercise on a plan day (the template's goal, not what happened). */
export interface PlanExercise {
  id: string;
  exerciseId: string;
  name: string; // resolved from the library for display
  sortOrder: number;
  targetSets?: number;
  targetRepsMin?: number;
  targetRepsMax?: number;
  targetWeight?: number;
  restSeconds?: number;
  notes?: string;
}

export type WorkoutSessionStatus = "planned" | "in_progress" | "completed" | "rest" | "skipped";

export interface WorkoutSet {
  id: string;
  setNumber: number;
  weightKg?: number;
  reps?: number;
  rpe?: number;
  completed: boolean;
}

export interface SessionExercise {
  id: string;
  exerciseId?: string;
  name: string; // exercise_name_snapshot
  sortOrder: number;
  targetSets?: number;
  targetRepsMin?: number;
  targetRepsMax?: number;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  date: string;
  status: WorkoutSessionStatus;
  planDayId?: string;
  durationSeconds?: number;
  energy?: number;
  planLabel?: string;
  planFocus?: string;
  note?: string;
  exercises: SessionExercise[];
}

export interface JournalEntry {
  id: string;
  date: string;
  mood: 1 | 2 | 3 | 4 | 5;
  body: string;
}

export interface TimelineEvent {
  time: string; // "09:00"
  section: SectionKey | "system";
  title: string;
  subtitle?: string;
}

export interface DayActivity {
  date: string;
  counts: Record<SectionKey, number>;
}

export type Range = "week" | "month" | "year";
export type MoodState = "great" | "streak" | "steady" | "difficult";
