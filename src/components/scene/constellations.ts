/*
  What each section adds to the sky: a constellation, a few drifting icons and
  the colour the hills take. Points sit in a 100×100 box; `lines` are runs of
  point indices joined in order.
*/

import type { SectionKey } from "@/lib/types";

export type SceneKey = SectionKey | "verse";

export interface SceneSpec {
  accent: string;
  points: [number, number][];
  lines: number[][];
  icons: string[];
}

export const SCENES: Record<SceneKey, SceneSpec> = {
  // The rabbit: home, settings, sign-in.
  verse: {
    accent: "var(--accent-purple)",
    points: [[30, 5], [21, 30], [34, 47], [27, 67], [50, 93], [73, 67], [66, 47], [79, 30], [70, 5], [56, 42], [44, 42], [41, 62], [59, 62]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0]],
    icons: ["Star", "PawPrint", "Sparkles", "Moon", "Rocket", "Heart"],
  },
  // A rocket.
  projects: {
    accent: "var(--accent-blue)",
    points: [[50, 3], [66, 27], [66, 60], [84, 82], [62, 75], [50, 95], [38, 75], [16, 82], [34, 60], [34, 27], [50, 38]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0], [4, 6]],
    icons: ["Rocket", "Code", "Lightbulb", "Target", "PenLine", "FolderKanban"],
  },
  // A dumbbell, tilted.
  workout: {
    accent: "var(--accent-purple)",
    points: [[8, 62], [20, 86], [18, 45], [40, 88], [30, 39], [51, 81], [49, 19], [70, 61], [60, 12], [82, 55], [80, 14], [92, 38], [40, 60], [60, 40]],
    lines: [[0, 1], [2, 3, 5, 4, 2], [12, 13], [6, 7, 9, 8, 6], [10, 11]],
    icons: ["Dumbbell", "Flame", "HeartPulse", "Timer", "Trophy", "Activity"],
  },
  // A climbing line and the coin it is climbing to.
  expenses: {
    accent: "var(--accent-mint)",
    points: [[4, 84], [26, 60], [43, 72], [64, 42], [76, 30], [70, 14], [84, 5], [97, 14], [97, 28], [84, 36]],
    lines: [[0, 1, 2, 3, 4], [4, 5, 6, 7, 8, 9, 4]],
    icons: ["Wallet", "PiggyBank", "TrendingUp", "ReceiptText", "ShoppingBag", "Coffee"],
  },
  // A heart.
  mental: {
    accent: "var(--accent-orange)",
    points: [[50, 92], [27, 71], [9, 48], [8, 26], [24, 11], [41, 15], [50, 31], [59, 15], [76, 11], [92, 26], [91, 48], [73, 71]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]],
    icons: ["Heart", "Cloud", "Wind", "Moon", "BookOpen", "Sun"],
  },
};

export function sceneFor(pathname: string): SceneKey {
  if (pathname.startsWith("/projects")) return "projects";
  if (pathname.startsWith("/workout")) return "workout";
  if (pathname.startsWith("/expenses")) return "expenses";
  if (pathname.startsWith("/mental-health")) return "mental";
  return "verse";
}
