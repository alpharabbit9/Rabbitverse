"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useUndoableDelete } from "@/components/ui/use-undoable-delete";
import { PlanView } from "./plan-view";
import { PlanDayCard } from "@/components/workout/plan-day-card";
import { PlanDayEditor } from "@/components/workout/plan-day-editor";
import { ExercisePicker } from "@/components/workout/exercise-picker";
import { CustomExerciseForm } from "@/components/workout/custom-exercise-form";
import { PlanSwitcher } from "@/components/workout/plan-switcher";
import { countPlanUses, deleteCustomExercise, deletePlanExercise, reorderPlanExercises } from "../plan-actions";
import type { Exercise, PlanExercise, WorkoutPlan, WorkoutPlanDay } from "@/lib/types";

/*
  The signed-in half of `/workout/plan`.

  It owns every piece of edit state and hands `PlanView` the controls through its
  slots, so the read-only layout is not forked. Three rules shape the state:

   - **One thing open at a time.** `open` is a single value, not a set. Two day
     cards in edit mode at once is a way to lose an unsaved edit you forgot was
     there, and on a phone only one is on screen anyway.
   - **Reordering is optimistic and local.** `order` holds a day's ids while the
     server catches up, so tapping the up-arrow twice quickly doesn't fight a
     revalidation. It is cleared as soon as fresh props arrive.
   - **Deleting a row is undoable; deleting an exercise is confirmed.** Removing
     one row from one day is cheap and reversible (`useUndoableDelete`, matching
     Expenses). Deleting a *custom exercise* cascades into every plan day that
     uses it, so it stops and says how many.

  Reorder is arrow buttons, not drag: there is no dnd library in the repo, a
  grip handle alone lies on touch, and arrows are keyboard-accessible for free.
*/

type Open =
  | { kind: "day"; weekday: number }
  | { kind: "add"; weekday: number }
  | { kind: "row"; weekday: number; exercise: PlanExercise }
  | { kind: "custom" }
  | null;

export function PlanBuilder({
  plan,
  days,
  plans,
  exercises,
  today,
  weekStart,
}: {
  plan: WorkoutPlan | null;
  days: WorkoutPlanDay[];
  plans: { id: string; name: string; isActive: boolean }[];
  exercises: Exercise[];
  today: string;
  weekStart: number;
}) {
  const [open, setOpen] = useState<Open>(null);
  const [order, setOrder] = useState<Record<number, string[]>>({});
  const [confirmExercise, setConfirmExercise] = useState<{ id: string; name: string; uses: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const close = useCallback(() => setOpen(null), []);

  const { hidden, remove } = useUndoableDelete(deletePlanExercise, { label: "Exercise removed" });

  /** Apply a day's optimistic order, dropping ids the server no longer returns. */
  const rowsFor = (day?: WorkoutPlanDay): PlanExercise[] => {
    const base = (day?.exercises ?? []).filter((e) => !hidden.has(e.id));
    const wanted = day ? order[day.weekday] : undefined;
    if (!wanted) return base;
    const byId = new Map(base.map((e) => [e.id, e]));
    const moved = wanted.map((id) => byId.get(id)).filter((e): e is PlanExercise => Boolean(e));
    // Anything added since the reorder was staged still has to appear.
    return [...moved, ...base.filter((e) => !wanted.includes(e.id))];
  };

  const move = (day: WorkoutPlanDay, index: number, delta: number) => {
    const rows = rowsFor(day);
    const to = index + delta;
    if (to < 0 || to >= rows.length) return;
    const ids = rows.map((e) => e.id);
    [ids[index], ids[to]] = [ids[to], ids[index]];
    setOrder((prev) => ({ ...prev, [day.weekday]: ids }));
    if (!day.id) return;
    void reorderPlanExercises(day.id, ids).then((res) => {
      if (!res.ok) {
        setOrder((prev) => {
          const next = { ...prev };
          delete next[day.weekday];
          return next;
        });
        toast.error(res.error ?? "Couldn't save that order.");
      }
    });
  };

  const askDeleteExercise = async (exercise: Exercise) => {
    const uses = await countPlanUses(exercise.id);
    setConfirmExercise({ id: exercise.id, name: exercise.name, uses });
  };

  return (
    <>
      <PlanView
        plan={plan}
        days={days}
        exercises={exercises}
        today={today}
        weekStart={weekStart}
        headerAction={<PlanSwitcher plan={plan} plans={plans} />}
        libraryAction={
          <Button
            size="sm"
            onClick={() => setOpen(open?.kind === "custom" ? null : { kind: "custom" })}
            faceClassName="px-3 py-2 text-xs"
          >
            <Icon name="Plus" size={13} />
            New
          </Button>
        }
        renderDay={(weekday, day, isToday) => {
          const rows = rowsFor(day);
          const editingDay = open?.kind === "day" && open.weekday === weekday;
          const adding = open?.kind === "add" && open.weekday === weekday;
          const editingRow = open?.kind === "row" && open.weekday === weekday ? open.exercise : undefined;

          return (
            <PlanDayCard
              weekday={weekday}
              day={day}
              isToday={isToday}
              exercises={rows}
              action={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${day?.label ?? "day"}`}
                  onClick={() => setOpen(editingDay ? null : { kind: "day", weekday })}
                >
                  <Icon name="Pencil" size={14} />
                </Button>
              }
              editor={editingDay ? <PlanDayEditor weekday={weekday} day={day} onDone={close} /> : undefined}
              renderRowAction={(exercise, index, total) => (
                <span className="flex shrink-0 items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${exercise.name} up`}
                    disabled={index === 0 || !day?.id}
                    onClick={() => day && move(day, index, -1)}
                  >
                    <Icon name="ChevronUp" size={14} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${exercise.name} down`}
                    disabled={index === total - 1 || !day?.id}
                    onClick={() => day && move(day, index, 1)}
                  >
                    <Icon name="ChevronDown" size={14} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${exercise.name} targets`}
                    onClick={() => setOpen({ kind: "row", weekday, exercise })}
                  >
                    <Icon name="Pencil" size={13} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    hue="rose"
                    aria-label={`Remove ${exercise.name}`}
                    onClick={() => remove(exercise.id)}
                  >
                    <Icon name="Trash2" size={13} />
                  </Button>
                </span>
              )}
              footer={
                editingRow ? (
                  <ExercisePicker
                    weekday={weekday}
                    planDayId={day?.id}
                    exercises={exercises}
                    editing={editingRow}
                    onDone={close}
                  />
                ) : adding ? (
                  <ExercisePicker weekday={weekday} planDayId={day?.id} exercises={exercises} onDone={close} />
                ) : (
                  <Button
                    block
                    variant="dashed"
                    size="sm"
                    onClick={() => setOpen({ kind: "add", weekday })}
                    faceClassName="gap-1.5 px-3 py-2 text-xs"
                  >
                    <Icon name="ListPlus" size={14} />
                    Add exercise
                  </Button>
                )
              }
            />
          );
        }}
        renderLibraryRow={(exercise) =>
          exercise.isCustom ? (
            <Button
              variant="ghost"
              size="icon-sm"
              hue="rose"
              aria-label={`Delete ${exercise.name}`}
              onClick={() => void askDeleteExercise(exercise)}
            >
              <Icon name="Trash2" size={14} />
            </Button>
          ) : null
        }
      />

      {open?.kind === "custom" && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <button type="button" aria-label="Cancel" onClick={close} className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
          <div role="dialog" aria-modal="true" aria-label="New exercise" className="glass-strong relative w-full max-w-md rounded-2xl p-5">
            <h2 className="font-semibold">New exercise</h2>
            <p className="mt-1 text-sm text-fg-secondary">
              It joins your library alongside the built-in catalogue, and only you can see it.
            </p>
            <CustomExerciseForm onDone={close} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmExercise !== null}
        title={`Delete "${confirmExercise?.name}"?`}
        description={
          confirmExercise?.uses
            ? `This also removes it from ${confirmExercise.uses} plan ${confirmExercise.uses === 1 ? "day" : "days"}. Past sessions keep the name you trained it under.`
            : "It isn't on any plan day. Past sessions keep the name you trained it under."
        }
        confirmLabel="Delete exercise"
        tone="danger"
        pending={busy}
        onCancel={() => setConfirmExercise(null)}
        onConfirm={async () => {
          if (!confirmExercise) return;
          setBusy(true);
          const res = await deleteCustomExercise(confirmExercise.id);
          setBusy(false);
          if (res.ok) toast.success("Exercise deleted ✓");
          else if (res.error) toast.error(res.error);
          setConfirmExercise(null);
        }}
      />
    </>
  );
}
