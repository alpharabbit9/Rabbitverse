"use client";

import { Icon } from "@/components/icon";
import { shortDate } from "@/lib/dates";
import { tint } from "@/components/projects/card/status";
import type { PersonalRecord } from "@/lib/workout-analytics";

/*
  B6 — the personal-record shelf.

  Ranked by *estimated* 1RM rather than by the raw weight, because 80kg x 8 is a
  stronger lift than 85kg x 5 and a shelf sorted on the heaviest number would
  quietly reward short sets. The weight and reps that produced it are shown
  beside it so the estimate is never the only thing on screen.
*/

export function PrShelf({ records, limit = 5 }: { records: PersonalRecord[]; limit?: number }) {
  if (!records.length) {
    return (
      <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-fg-muted">
        <span className="max-w-[220px]">Log a set with a weight and your first records will land here.</span>
      </div>
    );
  }

  return (
    <ol className="space-y-2">
      {records.slice(0, limit).map((pr, i) => (
        <li key={pr.exerciseId ?? pr.name} className="flex items-center gap-3 rounded-xl border border-border px-3 py-2">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold tabular-nums"
            style={{
              color: i === 0 ? "var(--accent-gold)" : "var(--fg-secondary)",
              background: tint(i === 0 ? "var(--accent-gold)" : "var(--fg-muted)", 12),
            }}
          >
            {i === 0 ? <Icon name="Trophy" size={14} /> : i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm font-medium">{pr.name}</span>
              {pr.isRecent && (
                <span
                  className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase"
                  style={{ color: "var(--accent-mint)", background: tint("var(--accent-mint)", 14) }}
                >
                  New
                </span>
              )}
            </span>
            <span className="mt-0.5 block text-xs text-fg-muted">
              {pr.weightKg}kg x {pr.reps} · {shortDate(pr.date)}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="number-display block text-sm font-bold tabular-nums">{pr.est1RM}kg</span>
            <span className="block text-[10px] text-fg-muted">est. 1RM</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
