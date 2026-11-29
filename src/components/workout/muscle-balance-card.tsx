"use client";

import { RadarBalance, type BalancePoint } from "@/components/charts/radar-balance";

/*
  B4 — where the work actually landed, as a six-axis split.

  The starvation case is real and worth handling explicitly: a brand-new account,
  or one that only logs cardio, produces a radar that is either empty or a single
  spike, and a chart like that reads as broken rather than as "not enough data
  yet". Below `minSessions` the card says so in words instead.
*/

/** Below this many logged sessions the radar is noise, not a signal. */
const MIN_SESSIONS = 3;

export function MuscleBalanceCard({
  data,
  sessionCount,
  height = 240,
  minSessions = MIN_SESSIONS,
}: {
  data: BalancePoint[];
  /** Completed sessions behind the numbers — drives the "not yet" state. */
  sessionCount: number;
  height?: number;
  minSessions?: number;
}) {
  const hasVolume = data.some((d) => d.you > 0);
  const short = Math.max(0, minSessions - sessionCount);

  if (!hasVolume || short > 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-fg-muted"
        style={{ height }}
      >
        <span className="max-w-[220px]">
          {!hasVolume
            ? "Log a few sets with a weight and your muscle split will fill in here."
            : `${short} more logged session${short === 1 ? "" : "s"} and this fills in.`}
        </span>
      </div>
    );
  }

  return <RadarBalance data={data} height={height} />;
}
