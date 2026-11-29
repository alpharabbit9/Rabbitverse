"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MUSCLE_KEYS, MUSCLE_LABELS, type MuscleKey } from "@/lib/muscles";
import { createCustomExercise } from "@/app/(app)/workout/plan-actions";
import type { LogResult } from "@/app/(app)/workout/action-helpers";

/*
  Add an exercise of your own to the catalogue.

  The muscle pickers post the fixed keys from `lib/muscles.ts` rather than free
  text, because `muscleWeights()` silently drops anything it does not recognise —
  a typed "abs" would create an exercise that never appears on any radar and
  gives no clue why. The action re-validates with `isMuscleKey` regardless.
*/

const INITIAL: LogResult = { ok: false, error: null };

const inputCls =
  "w-full min-w-0 rounded-lg border border-border bg-card-hover/60 px-2.5 py-2 text-sm text-fg " +
  "outline-none transition-colors hover:border-border-strong focus:border-border-strong";

const EQUIPMENT = ["barbell", "dumbbell", "machine", "cable", "bodyweight", "kettlebell", "band", "other"];

export function CustomExerciseForm({ onDone }: { onDone: () => void }) {
  const [primary, setPrimary] = useState<MuscleKey>("chest");
  const [secondary, setSecondary] = useState<Set<MuscleKey>>(() => new Set());

  const [, action, pending] = useActionState(async (prev: LogResult, formData: FormData) => {
    const res = await createCustomExercise(prev, formData);
    if (res.ok) {
      toast.success("Exercise added ✓");
      onDone();
    } else if (res.error) {
      toast.error(res.error);
    }
    return res;
  }, INITIAL);

  const toggleSecondary = (k: MuscleKey) =>
    setSecondary((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  return (
    <form action={action} className="mt-3 space-y-3 rounded-xl border border-border-strong p-3">
      <input type="hidden" name="primary_muscle" value={primary} />
      {[...secondary].map((k) => (
        <input key={k} type="hidden" name="secondary_muscles" value={k} />
      ))}

      <label className="block">
        <span className="mb-1 block text-xs text-fg-secondary">Name</span>
        <input name="name" required maxLength={60} autoFocus placeholder="Landmine Press" className={inputCls} />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0">
          <span className="mb-1 block text-xs text-fg-secondary">Equipment</span>
          <select name="equipment" defaultValue="barbell" className={inputCls}>
            {EQUIPMENT.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs text-fg-secondary">Type</span>
          <select name="category" defaultValue="compound" className={inputCls}>
            <option value="compound">compound</option>
            <option value="isolation">isolation</option>
            <option value="cardio">cardio</option>
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs text-fg-secondary">Main muscle</span>
        <select value={primary} onChange={(e) => setPrimary(e.target.value as MuscleKey)} className={inputCls}>
          {MUSCLE_KEYS.map((k) => (
            <option key={k} value={k}>
              {MUSCLE_LABELS[k]}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend className="mb-1.5 text-xs text-fg-secondary">Also works (optional)</legend>
        <div className="flex flex-wrap gap-1.5">
          {MUSCLE_KEYS.filter((k) => k !== primary).map((k) => (
            <Button
              key={k}
              size="sm"
              variant={secondary.has(k) ? "primary" : "ghost"}
              selected={secondary.has(k)}
              onClick={() => toggleSecondary(k)}
              className="[--rv-pad:2px]"
              faceClassName="px-2.5 py-1.5 text-[11px] font-medium"
            >
              {MUSCLE_LABELS[k]}
            </Button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] text-fg-secondary">Default reps min</span>
          <input name="default_rep_min" type="number" min={1} max={100} placeholder="8" className={inputCls} />
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] text-fg-secondary">Default reps max</span>
          <input name="default_rep_max" type="number" min={1} max={100} placeholder="12" className={inputCls} />
        </label>
      </div>

      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" loading={pending} faceClassName="px-3 py-2 text-sm">
          Add exercise
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone} disabled={pending} faceClassName="px-3 py-2 text-sm">
          Cancel
        </Button>
      </div>
    </form>
  );
}
