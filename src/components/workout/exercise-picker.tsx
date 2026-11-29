"use client";

import { useActionState, useMemo, useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { addPlanExercise, updatePlanExercise } from "@/app/(app)/workout/plan-actions";
import type { LogResult } from "@/app/(app)/workout/action-helpers";
import type { Exercise, PlanExercise } from "@/lib/types";

/*
  Add an exercise to a plan day, or edit the targets of one already on it.

  Both live in one component because the target fields are identical and the
  only difference is whether an exercise is being chosen — an edit is a fixed
  exercise with the same six inputs. Two components would have meant two copies
  of the validation-shaped markup drifting apart.

  Same reducer-not-effect rule as `plan-day-editor.tsx`: closing on success has
  to happen where the result is produced.
*/

const INITIAL: LogResult = { ok: false, error: null };

const inputCls =
  "w-full min-w-0 rounded-lg border border-border bg-card-hover/60 px-2 py-1.5 text-sm tabular-nums text-fg " +
  "outline-none transition-colors hover:border-border-strong focus:border-border-strong";

export function ExercisePicker({
  weekday,
  planDayId,
  exercises,
  editing,
  onDone,
}: {
  weekday: number;
  /** Absent on a plan day that has never been saved — the action creates it. */
  planDayId?: string;
  exercises: Exercise[];
  /** When set, this edits an existing row instead of adding a new one. */
  editing?: PlanExercise;
  onDone: () => void;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(editing?.exerciseId ?? null);

  const [, action, pending] = useActionState(async (prev: LogResult, formData: FormData) => {
    const res = editing ? await updatePlanExercise(prev, formData) : await addPlanExercise(prev, formData);
    if (res.ok) {
      toast.success(editing ? "Targets updated ✓" : "Exercise added ✓");
      onDone();
    } else if (res.error) {
      toast.error(res.error);
    }
    return res;
  }, INITIAL);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return exercises.slice(0, 6);
    return exercises.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 6);
  }, [exercises, query]);

  const chosen = exercises.find((e) => e.id === picked);

  return (
    <form action={action} className="mt-3 space-y-2.5 rounded-xl border border-border-strong p-3">
      <input type="hidden" name="weekday" value={weekday} />
      {planDayId && <input type="hidden" name="plan_day_id" value={planDayId} />}
      {editing && <input type="hidden" name="id" value={editing.id} />}
      <input type="hidden" name="exercise_id" value={picked ?? ""} />

      {editing ? (
        <p className="truncate text-sm font-medium">{editing.name}</p>
      ) : chosen ? (
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{chosen.name}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPicked(null)}
            faceClassName="px-2 py-1 text-[11px]"
            aria-label="Choose a different exercise"
          >
            Change
          </Button>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="relative block">
            <Icon name="Search" size={14} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-fg-muted" />
            <span className="sr-only">Find an exercise</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find an exercise"
              autoFocus
              className={`${inputCls} py-2 pr-2 pl-8`}
            />
          </label>
          <ul className="max-h-[168px] space-y-1 overflow-y-auto">
            {matches.length ? (
              matches.map((e) => (
                <li key={e.id}>
                  <Button
                    block
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPicked(e.id);
                      setQuery("");
                    }}
                    className="[--rv-pad:2px]"
                    faceClassName="justify-start gap-2 px-2.5 py-2 text-sm font-normal"
                  >
                    <span className="min-w-0 truncate">{e.name}</span>
                  </Button>
                </li>
              ))
            ) : (
              <li className="px-2 py-2 text-xs text-fg-muted">Nothing matches that.</li>
            )}
          </ul>
        </div>
      )}

      {(chosen || editing) && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Sets" name="target_sets" defaultValue={editing?.targetSets} placeholder="4" min={1} max={20} />
            <Field
              label="Reps min"
              name="target_reps_min"
              defaultValue={editing?.targetRepsMin ?? chosen?.defaultRepMin}
              placeholder="6"
              min={1}
              max={100}
            />
            <Field
              label="Reps max"
              name="target_reps_max"
              defaultValue={editing?.targetRepsMax ?? chosen?.defaultRepMax}
              placeholder="10"
              min={1}
              max={100}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Weight (kg)" name="target_weight" defaultValue={editing?.targetWeight} placeholder="60" min={0} max={999} step={0.5} />
            <Field label="Rest (s)" name="rest_seconds" defaultValue={editing?.restSeconds} placeholder="90" min={0} max={900} />
          </div>
          <label className="block">
            <span className="mb-1 block text-xs text-fg-secondary">Note (optional)</span>
            <input name="notes" defaultValue={editing?.notes ?? ""} maxLength={200} placeholder="Last set to failure" className={inputCls} />
          </label>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" size="sm" loading={pending} faceClassName="px-3 py-2 text-sm">
              {editing ? "Save" : "Add"}
            </Button>
            <Button variant="ghost" size="sm" onClick={onDone} disabled={pending} faceClassName="px-3 py-2 text-sm">
              Cancel
            </Button>
          </div>
        </>
      )}

      {!chosen && !editing && (
        <Button variant="ghost" size="sm" block onClick={onDone} faceClassName="px-3 py-2 text-sm">
          Cancel
        </Button>
      )}
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  min,
  max,
  step,
}: {
  label: string;
  name: string;
  defaultValue?: number;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[11px] text-fg-secondary">{label}</span>
      <input
        name={name}
        type="number"
        inputMode="decimal"
        defaultValue={defaultValue ?? ""}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        className={inputCls}
      />
    </label>
  );
}
