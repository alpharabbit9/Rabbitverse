import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getWorkoutPlanPage } from "@/lib/data/workout";
import { exerciseLibrary as sampleExercises, workoutPlan as samplePlan } from "@/lib/sample-data";
import { currentDay, getLocaleContext } from "@/lib/session";
import { PlanBuilder } from "./plan-builder";
import { PlanView } from "./plan-view";

/*
  The plan builder's route. Three Supabase queries and no history — see
  `getWorkoutPlanPage`.

  Demo mode renders the read-only `PlanView`; signed in, `PlanBuilder` wraps the
  same view and hangs the write controls on its slots. Neither branch forks the
  layout, so what a visitor sees and what an owner edits cannot drift apart.
*/

export default async function WorkoutPlanPage() {
  const today = await currentDay();

  if (!isSupabaseConfigured) {
    return (
      <PlanView
        plan={{ id: "demo-plan", name: "My Plan", description: "Push · Pull · Legs, with two rest days.", isActive: true }}
        days={samplePlan}
        exercises={sampleExercises}
        today={today}
        weekStart={0}
      />
    );
  }

  const [{ plan, days, plans, exercises }, { weekStart }] = await Promise.all([
    getWorkoutPlanPage(),
    getLocaleContext(),
  ]);

  return (
    <PlanBuilder plan={plan} days={days} plans={plans} exercises={exercises} today={today} weekStart={weekStart} />
  );
}
