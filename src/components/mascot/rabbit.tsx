"use client";

import { cn } from "@/lib/utils";
import { poseFor } from "./poses";
import { RabbitFigure } from "./rabbit-figure";
import type { MascotProps } from "./types";

/**
 * Rabbit — the default, in the blue hoodie. Unlike the other species, which are
 * drawn in code inside `MascotShell`, this one is rendered artwork: six poses
 * from the character sheets (`poses.ts`), each moved by CSS (`rabbit-figure.tsx`).
 */
export function Rabbit({ state = "walking", size = 120, glow = true, pose, flip, className }: MascotProps) {
  const lively = state === "celebrating" || state === "running";
  return (
    <div className={cn("relative inline-flex items-end justify-center", className)} style={{ width: size, height: size }}>
      {glow && (
        <div
          className="absolute inset-0 rounded-full blur-2xl"
          style={{ background: `radial-gradient(circle, rgba(91,124,250,${lively ? 0.5 : 0.3}), transparent 66%)` }}
        />
      )}
      <RabbitFigure pose={pose ?? poseFor(state)} size={size} flip={flip} celebrate={!pose && state === "celebrating"} />
    </div>
  );
}
