"use client";

import { useMascot } from "./provider";
import type { MascotProps } from "./types";

/** The user's own mascot, dropped into a moment: an empty list, a wait, a win. */
export function MascotMoment(props: MascotProps) {
  const { Component } = useMascot();
  return (
    <span aria-hidden className="pointer-events-none inline-flex shrink-0">
      <Component glow={false} {...props} />
    </span>
  );
}
