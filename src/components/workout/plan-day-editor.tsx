"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WEEKDAYS_LONG } from "@/lib/dates";
import { saveWorkoutPlanDay } from "@/app/(app)/workout/plan-actions";
import type { LogResult } from "@/app/(app)/workout/action-helpers";
import type { WorkoutPlanDay } from "@/lib/types";

/*
  The label / focus / rest-day form for one plan day.

  The toast and the close live **inside the `useActionState` reducer**, not in an
  effect on the result. An effect fires an extra render for every result and
  re-fires on an identical one — save the same day twice with no changes and the
  card would never close, because `{ok:true,error:null}` is `===` to the last
  state and the effect's dependency never changes.

  `is_rest_day` is a real checkbox. It used to be inferred from the label with
  `/\brest\b/i`, which made "Rest-day mobility" a rest day, "Recovery" not one,
  and a day called "Rest" unable to carry exercises.
*/

const INITIAL: LogResult = { ok: false, error: null };

const inputCls =
  "w-full min-w-0 rounded-lg border border-border bg-card-hover/60 px-2.5 py-2 text-sm text-fg " +
  "outline-none transition-colors hover:border-border-strong focus:border-border-strong";

export function PlanDayEditor({
  weekday,
  day,
  onDone,
}: {
  weekday: number;
  day?: WorkoutPlanDay;
  onDone: () => void;
}) {
  const [, action, pending] = useActionState(async (prev: LogResult, formData: FormData) => {
    const res = await saveWorkoutPlanDay(prev, formData);
    if (res.ok) {
      toast.success("Day updated ✓");
      onDone();
    } else if (res.error) {
      toast.error(res.error);
    }
    return res;
  }, INITIAL);

  const name = WEEKDAYS_LONG[weekday];

  return (
    <form action={action} className="mt-3 space-y-2.5">
      <input type="hidden" name="weekday" value={weekday} />
      <label className="block">
        <span className="mb-1 block text-xs text-fg-secondary">Session name</span>
        <input
          name="label"
          defaultValue={day?.label ?? ""}
          placeholder="Push · Legs · Rest"
          aria-label={`${name} session name`}
          maxLength={40}
          required
          autoFocus
          className={inputCls}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs text-fg-secondary">Focus (optional)</span>
        <input
          name="focus"
          defaultValue={day?.focus ?? ""}
          placeholder="Chest · Shoulders · Triceps"
          aria-label={`${name} focus`}
          maxLength={80}
          className={inputCls}
        />
      </label>
      <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-border px-2.5 py-2">
        <input
          type="checkbox"
          name="is_rest_day"
          defaultChecked={day?.isRestDay ?? false}
          className="size-4 accent-[var(--accent-purple)]"
        />
        <span className="text-sm">Rest day</span>
        <span className="ml-auto text-[11px] text-fg-muted">no session expected</span>
      </label>
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" loading={pending} faceClassName="px-3 py-2 text-sm">
          Save
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone} disabled={pending} faceClassName="px-3 py-2 text-sm">
          Cancel
        </Button>
      </div>
    </form>
  );
}
