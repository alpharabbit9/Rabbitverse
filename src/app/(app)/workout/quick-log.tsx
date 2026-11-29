"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { logWeight, saveHeight, setWorkoutDay, type LogResult } from "./actions";
import type { DayStatus } from "@/components/workout/session-status";

/*
  The Workout dashboard's write controls, moved out of the retired
  `workout-forms.tsx` and re-hung on the bento: the done/rest tap now lives
  inside the Today hero (B1) and the body-stat forms under the weight trend (B5).

  The forms themselves are unchanged in substance — same Server Actions, same
  today-or-yesterday window, same `useActionState` + toast-in-an-effect pattern
  the rest of the app uses. What changed is where they sit and that the optimistic
  status is owned one level up, by the dashboard, so the hero's status pill and
  these buttons can never disagree mid-flight.
*/

const INITIAL: LogResult = { ok: false, error: null };

/**
 * "Did you train today?" — one tap marks the day done or rest.
 *
 * A day with a live session is deliberately read-only here: `setWorkoutDay`
 * refuses to touch an `in_progress` row (it would end someone's workout and
 * overwrite its timestamps), so the UI says so rather than firing a write that
 * is guaranteed to come back as an error toast.
 */
export function TodayQuickLog({
  planLabel,
  status,
  onOptimistic,
}: {
  planLabel: string;
  status: DayStatus;
  /** Lifted to the dashboard so the hero's pill moves with the tap. */
  onOptimistic: (next: DayStatus) => void;
}) {
  const [state, action, pending] = useActionState(setWorkoutDay, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.ok) toast.success("Today updated ✓");
    else if (state.error) toast.error(state.error);
  }, [state]);

  if (status === "in_progress") {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-border bg-card-hover/40 px-3 py-2.5 text-xs text-fg-secondary">
        <Icon name="Play" size={14} style={{ color: "var(--accent-blue)" }} />
        This session is still running — finish it from the session screen.
      </p>
    );
  }

  const handleAction = (formData: FormData) => {
    onOptimistic(formData.get("done") === "true" ? "completed" : "rest");
    action(formData);
  };

  const submit = (done: boolean) => {
    if (doneRef.current) doneRef.current.value = String(done);
    formRef.current?.requestSubmit();
  };

  const isDone = status === "completed";

  return (
    <form ref={formRef} action={handleAction} className="flex gap-2">
      <input type="hidden" name="plan_label" value={planLabel} />
      <input ref={doneRef} type="hidden" name="done" value="true" />
      <Button
        variant={isDone ? "secondary" : "primary"}
        onClick={() => submit(true)}
        loading={pending}
        disabled={isDone}
        className="flex-1"
        faceClassName="px-4 py-2.5 text-sm font-semibold"
      >
        <Icon name="Check" size={16} />
        {isDone ? `${planLabel} logged` : `Mark ${planLabel || "workout"} done`}
      </Button>
      <Button
        onClick={() => submit(false)}
        disabled={pending || status === "rest"}
        faceClassName="px-4 py-2.5 text-sm"
      >
        Rest
      </Button>
    </form>
  );
}

/**
 * Body stats, inline under the weight trend: today's weigh-in, plus height
 * behind a disclosure because it is a one-time value that would otherwise take
 * permanent space on the card for a number nobody edits twice.
 */
export function BodyStatsQuickLog({ latestWeight, heightCm }: { latestWeight?: number; heightCm: number | null }) {
  return (
    <div className="space-y-3">
      <WeightForm latestWeight={latestWeight} />
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs text-fg-muted hover:text-fg-secondary">
          <Icon name="ChevronDown" size={13} className="transition-transform group-open:rotate-180" />
          {heightCm ? `Height ${heightCm}cm — change it` : "Set your height to unlock BMI"}
        </summary>
        <div className="mt-3">
          <HeightForm heightCm={heightCm} />
        </div>
      </details>
    </div>
  );
}

/** Log today's weight (+ optional body-fat %). */
function WeightForm({ latestWeight }: { latestWeight?: number }) {
  const [state, action, pending] = useActionState(logWeight, INITIAL);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      toast.success("Weight logged ✓");
      ref.current?.reset();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <form ref={ref} action={action} className="flex flex-wrap items-end gap-2">
      <label className="min-w-[104px] flex-1">
        <span className="mb-1 block text-xs text-fg-secondary">Weight (kg)</span>
        <input
          name="weight"
          type="number"
          step="0.1"
          min="1"
          required
          placeholder={latestWeight ? String(latestWeight) : "78.5"}
          className="w-full rounded-xl border border-border bg-card-hover/60 px-3 py-2.5 text-sm outline-none focus:border-border-strong"
        />
      </label>
      <label className="min-w-[104px] flex-1">
        <span className="mb-1 block text-xs text-fg-secondary">Body fat % (optional)</span>
        <input
          name="body_fat"
          type="number"
          step="0.1"
          min="1"
          placeholder="18"
          className="w-full rounded-xl border border-border bg-card-hover/60 px-3 py-2.5 text-sm outline-none focus:border-border-strong"
        />
      </label>
      <Button type="submit" variant="primary" loading={pending} faceClassName="px-4 py-2.5 text-sm">
        {pending ? "Saving…" : "Log"}
      </Button>
    </form>
  );
}

/** Set the profile height (cm) once — this is what unlocks the BMI number. */
function HeightForm({ heightCm }: { heightCm: number | null }) {
  const [state, action, pending] = useActionState(saveHeight, INITIAL);

  useEffect(() => {
    if (state.ok) toast.success("Height saved ✓");
    else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <label className="min-w-[104px] flex-1">
        <span className="mb-1 block text-xs text-fg-secondary">Height (cm)</span>
        <input
          name="height"
          type="number"
          step="0.1"
          min="50"
          max="260"
          required
          defaultValue={heightCm ?? ""}
          placeholder="175"
          className="w-full rounded-xl border border-border bg-card-hover/60 px-3 py-2.5 text-sm outline-none focus:border-border-strong"
        />
      </label>
      <Button type="submit" loading={pending} faceClassName="px-4 py-2.5 text-sm">
        {pending ? "Saving…" : heightCm ? "Update" : "Save"}
      </Button>
    </form>
  );
}
