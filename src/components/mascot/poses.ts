/*
  The rabbit's artwork: seven renders cut from the character sheets, and which one
  goes with which moment. Pure data, so server components can use it too.

  Every image keeps the sheet's scale, so a sitting rabbit is naturally shorter
  than a standing one. `STAGE` is the height all of them are measured against.
*/
import type { MascotState } from "./types";

export type RabbitPose = "run" | "sit" | "tired" | "front" | "side" | "back" | "gaze";

export interface PoseArt {
  src: string;
  width: number;
  height: number;
  /** Open eyes as [cx, cy, rx, ry, tilt°] in image pixels, for the blink. */
  eyes: readonly (readonly [number, number, number, number, number])[];
}

/** Pixel height a full `size` stands for: the tallest pose plus headroom. */
export const STAGE = 830;

export const POSES: Record<RabbitPose, PoseArt> = {
  run: { src: "/mascot/run.webp", width: 485, height: 722, eyes: [[332, 259, 25, 29, -8], [420, 263, 10, 27, 4]] },
  sit: { src: "/mascot/sit.webp", width: 407, height: 741, eyes: [[169, 300, 34, 30, -8], [280, 281, 19, 30, -8]] },
  tired: { src: "/mascot/tired.webp", width: 435, height: 616, eyes: [] },
  front: { src: "/mascot/front.webp", width: 410, height: 794, eyes: [[144, 287, 25, 30, 0], [274, 287, 25, 30, 0]] },
  side: { src: "/mascot/side.webp", width: 333, height: 799, eyes: [[265, 282, 19, 31, -4]] },
  /** Seated with its back to us, looking up: the moon scene. */
  gaze: { src: "/mascot/gaze.webp", width: 477, height: 600, eyes: [] },
  back: { src: "/mascot/back.webp", width: 406, height: 795, eyes: [] },
};

/** The pose for a mood. Celebrating is the standing rabbit, jumping. */
export function poseFor(state: MascotState): RabbitPose {
  switch (state) {
    case "running":
      return "run";
    case "tired":
      return "tired";
    case "sleeping":
      return "sit";
    default:
      return "front";
  }
}
