import type { HueName } from "./hues";
import type { LifeSignals } from "./life-score";

/*
  The one thing worth doing next: the weakest signal that a single action can
  move today. Pure, so the choice can be tested.
*/

export interface NextMove {
  text: string;
  cta: string;
  href: string;
  hue: HueName;
}

/** Above this in every area, there is nothing to fix — only a streak to keep. */
const HEALTHY = 80;

const MOVES: Record<"productivity" | "fitness" | "money" | "mental" | "focus", NextMove> = {
  productivity: { text: "finish one small milestone on a project.", cta: "Open projects", href: "/projects", hue: "blue" },
  fitness: { text: "log a workout, even a short one.", cta: "Log workout", href: "/workout", hue: "purple" },
  money: { text: "look at where this week's money went.", cta: "Review spending", href: "/expenses", hue: "mint" },
  mental: { text: "take a minute to check in with yourself.", cta: "Check in", href: "/mental-health", hue: "orange" },
  focus: { text: "log anything today. Showing up is its own score.", cta: "Quick log", href: "/quick-add", hue: "purple" },
};

export function nextMove(signals: LifeSignals): NextMove {
  const keys = Object.keys(MOVES) as (keyof typeof MOVES)[];
  const weakest = keys.reduce((a, b) => (signals[b] < signals[a] ? b : a));
  if (signals[weakest] >= HEALTHY) {
    return { text: "everything is in good shape. Log today to keep the streak.", cta: "Quick log", href: "/quick-add", hue: "mint" };
  }
  return MOVES[weakest];
}
