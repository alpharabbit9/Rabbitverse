"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { tint } from "@/components/projects/card/status";
import { MUSCLE_KEYS, MUSCLE_LABELS, isMuscleKey, type MuscleKey } from "@/lib/muscles";
import { cn } from "@/lib/utils";
import type { Exercise } from "@/lib/types";

/*
  L1 — the exercise catalogue: ~46 global rows plus the user's own customs.

  Filtering is client-side over the whole list. That is the right call here and
  not laziness: the list arrives complete with the page (one query, no pagination
  in the schema), it is small enough to filter in a keystroke, and a
  server-filtered search would put a round trip between typing and seeing.

  A muscle filter matches the primary *or* a secondary, because "show me back
  work" should surface Pull-Ups whether the tag sits in either column. The
  seed's `legs` key is not one of the eleven, so cardio rows answer to the three
  leg filters through `muscleWeights` semantics — matched explicitly below.
*/

/** `legs` is the seed's undocumented twelfth key; these three stand in for it. */
const LEG_KEYS: MuscleKey[] = ["quads", "hamstrings", "glutes"];

function matchesMuscle(ex: Exercise, key: MuscleKey): boolean {
  const tags = [ex.primaryMuscle, ...ex.secondaryMuscles].filter(Boolean).map((m) => String(m).toLowerCase());
  if (tags.includes(key)) return true;
  return tags.includes("legs") && LEG_KEYS.includes(key);
}

export function ExerciseLibraryCard({
  exercises,
  action,
  renderRowAction,
  emptyHint = "No exercise matches that.",
}: {
  exercises: Exercise[];
  /** Header slot — the "New exercise" button in 2B. */
  action?: React.ReactNode;
  renderRowAction?: (exercise: Exercise) => React.ReactNode;
  emptyHint?: string;
}) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<MuscleKey | null>(null);

  // Only offer filters the catalogue can actually satisfy, so a chip never
  // returns an empty list.
  const availableMuscles = useMemo(
    () => MUSCLE_KEYS.filter((k) => exercises.some((e) => matchesMuscle(e, k))),
    [exercises],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((e) => {
      if (muscle && !matchesMuscle(e, muscle)) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        (e.equipment ?? "").toLowerCase().includes(q) ||
        (e.primaryMuscle ?? "").toLowerCase().includes(q)
      );
    });
  }, [exercises, query, muscle]);

  const customs = exercises.filter((e) => e.isCustom).length;

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="heading-display text-[17px] font-semibold">Exercise Library</h3>
          <p className="mt-0.5 text-xs text-fg-muted">
            {exercises.length} exercise{exercises.length === 1 ? "" : "s"}
            {customs > 0 && ` · ${customs} yours`}
          </p>
        </div>
        {action}
      </div>

      <label className="relative block">
        <Icon name="Search" size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-fg-muted" />
        <span className="sr-only">Search exercises</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, muscle or kit"
          className="w-full rounded-xl border border-border bg-card-hover/60 py-2.5 pr-3 pl-9 text-sm outline-none transition-colors hover:border-border-strong focus:border-border-strong"
        />
      </label>

      <div className="-mx-1 mt-2.5 flex flex-wrap gap-1.5 px-1">
        {availableMuscles.map((k) => (
          <Button
            key={k}
            size="sm"
            variant={muscle === k ? "primary" : "ghost"}
            selected={muscle === k}
            onClick={() => setMuscle(muscle === k ? null : k)}
            className="[--rv-pad:2px]"
            faceClassName="px-2.5 py-1 text-[11px] font-medium"
          >
            {MUSCLE_LABELS[k]}
          </Button>
        ))}
      </div>

      <ul className="mt-3 max-h-[420px] min-w-0 flex-1 space-y-1.5 overflow-y-auto">
        {filtered.length ? (
          filtered.map((e) => (
            <li
              key={e.id}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-border px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium">{e.name}</span>
                  {e.isCustom && (
                    <span
                      className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase"
                      style={{ color: "var(--accent-gold)", background: tint("var(--accent-gold)", 14) }}
                    >
                      Yours
                    </span>
                  )}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-fg-muted">
                  {muscleLabel(e.primaryMuscle)}
                  {e.equipment && <span>· {e.equipment}</span>}
                  {e.defaultRepMin && e.defaultRepMax && (
                    <span className="tabular-nums">
                      · {e.defaultRepMin}-{e.defaultRepMax} reps
                    </span>
                  )}
                </p>
              </div>
              {renderRowAction?.(e)}
            </li>
          ))
        ) : (
          <li className={cn("flex min-h-[80px] items-center justify-center rounded-xl border border-dashed border-border px-3 text-center text-xs text-fg-muted")}>
            {emptyHint}
          </li>
        )}
      </ul>
    </div>
  );
}

/** A raw muscle tag as a label — including the seed's `legs`, which is not a key. */
function muscleLabel(raw?: string): string {
  if (!raw) return "Unclassified";
  const key = raw.trim().toLowerCase();
  if (isMuscleKey(key)) return MUSCLE_LABELS[key];
  return key === "legs" ? "Legs" : raw;
}
