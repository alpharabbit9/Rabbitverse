"use client";

import { useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { greeting } from "@/lib/dates";
import { useLocale } from "@/components/locale-provider";
import { Icon } from "@/components/icon";
import { useMascot } from "@/components/mascot/provider";
import type { MascotState } from "@/components/mascot/types";
import { MOOD_EMOJI, MOOD_LABEL } from "@/lib/motivation";
import type { MoodState } from "@/lib/types";

/** Re-check the clock each minute, and when the app comes back to the front. */
function onClock(check: () => void) {
  const id = setInterval(check, 60_000);
  document.addEventListener("visibilitychange", check);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", check);
  };
}

export function PageHeader({
  name,
  subtitle,
  streakDays,
  level,
  mood,
  mascotState,
}: {
  name: string;
  subtitle: string;
  streakDays: number;
  level: number;
  mood: MoodState;
  mascotState: MascotState;
}) {
  const { tz } = useLocale();
  const { Component: Mascot } = useMascot();
  // The snapshot is the text, so a tick re-renders only when the greeting changes.
  const read = () => greeting(tz).text;
  const text = useSyncExternalStore(onClock, read, read);
  const { emoji } = greeting(tz);

  return (
    <div className="relative flex items-start justify-between gap-4">
      <div className="min-w-0">
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="heading-display text-2xl font-bold sm:text-[32px] sm:leading-[1.1]"
          suppressHydrationWarning
        >
          {text}, {name} <span className="align-middle">{emoji}</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-1 text-sm text-fg-secondary sm:text-base"
        >
          {subtitle}
        </motion.p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm">
            <Icon name="Flame" size={15} style={{ color: "var(--accent-orange)" }} />
            <span className="font-semibold">{streakDays}</span>
            <span className="text-xs text-fg-muted">day streak</span>
          </span>
          <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm">
            <Icon name="Star" size={15} style={{ color: "var(--accent-gold)" }} />
            <span className="text-fg-secondary">Rabbit Lv</span>
            <span className="font-semibold">{level}</span>
          </span>
          <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm">
            <span className="text-xs text-fg-muted">Mood:</span>
            <span className="font-medium">{MOOD_LABEL[mood]}</span>
            <span>{MOOD_EMOJI[mood]}</span>
          </span>
        </div>
      </div>

      <div className="relative shrink-0">
        <span className="hidden sm:block">
          <Mascot state={mascotState} size={164} />
        </span>
        <span className="-ml-9 -mr-4 block sm:hidden">
          <Mascot state={mascotState} size={104} />
        </span>
      </div>
    </div>
  );
}
