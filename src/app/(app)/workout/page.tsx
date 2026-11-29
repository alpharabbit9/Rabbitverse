import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getExercises, getWorkoutData } from "@/lib/data/workout";
import { getTargets } from "@/lib/data/targets";
import { DEFAULT_TARGETS, sectionTargetStatuses } from "@/lib/targets";
import {
  activity as sampleActivity,
  bodyMetrics as sampleMetrics,
  exerciseLibrary as sampleExercises,
  heightCm as sampleHeight,
  workoutLogs as sampleLogs,
  workoutPlan as samplePlan,
  workoutSessions as sampleSessions,
} from "@/lib/sample-data";
import { WorkoutDashboard } from "./workout-dashboard";
import { currentDay } from "@/lib/session";

/*
  Two reads, in parallel:

   - `getWorkoutData` — unchanged from Phase 1 and not over-fetching. Its three
     windows each feed something distinct: 364 thin days for the heatmap and
     streaks, 30 rich days (exercises + sets) for volume/PRs/muscle balance, and
     the body-metric series for the weight trend.
   - `getExercises` — the catalogue. `workout_session_exercises` freezes only a
     name, so muscle attribution has nowhere else to read `primary_muscle` from.
     Deliberately a separate read: embedding `exercise_library(...)` in the
     session select would join it once per session-exercise (~150 rows over 30
     days) instead of fetching 46 once.
*/

export default async function WorkoutPage() {
  const today = await currentDay();

  if (!isSupabaseConfigured) {
    return (
      <WorkoutDashboard
        today={today}
        weekStart={0}
        statuses={sectionTargetStatuses("workout", { today, targets: DEFAULT_TARGETS, workoutLogs: sampleLogs })}
        weeklyTarget={DEFAULT_TARGETS.weeklyWorkouts}
        workoutLogs={sampleLogs}
        recentSessions={sampleSessions}
        bodyMetrics={sampleMetrics}
        workoutPlan={samplePlan}
        exercises={sampleExercises}
        heightCm={sampleHeight}
        activity={sampleActivity}
      />
    );
  }

  const [{ workoutLogs, recentSessions, bodyMetrics, workoutPlan, heightCm, weekStart, activity }, exercises, targets] =
    await Promise.all([getWorkoutData(today), getExercises(), getTargets()]);

  return (
    <WorkoutDashboard
      today={today}
      weekStart={weekStart}
      statuses={sectionTargetStatuses("workout", { today, targets, workoutLogs, weekStart })}
      weeklyTarget={targets.weeklyWorkouts}
      workoutLogs={workoutLogs}
      recentSessions={recentSessions}
      bodyMetrics={bodyMetrics}
      workoutPlan={workoutPlan}
      exercises={exercises}
      heightCm={heightCm}
      activity={activity}
      canLog
    />
  );
}
