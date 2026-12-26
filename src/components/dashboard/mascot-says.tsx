"use client";

import { motion } from "motion/react";
import { Icon } from "@/components/icon";
import { useMascot } from "@/components/mascot/provider";
import type { Insight } from "@/lib/motivation";

export function MascotSays({ insights }: { insights: Insight[] }) {
  const { name, Component: Mascot } = useMascot();

  return (
    <div className="glass relative overflow-hidden rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-card-hover">
          <Icon name="Sparkles" size={15} style={{ color: "var(--accent-purple)" }} />
        </span>
        <h3 className="heading-display text-[17px] font-semibold">{name} says</h3>
      </div>
      <ul className="space-y-2.5 pr-20 sm:pr-28">
        {insights.map((ins, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.08 }}
            className="flex items-start gap-2.5 text-sm text-fg-secondary"
          >
            <Icon name={ins.icon} size={16} className="shrink-0" style={{ color: ins.tone, marginTop: 2 }} />
            <span>{ins.text}</span>
          </motion.li>
        ))}
      </ul>
      <div className="pointer-events-none absolute bottom-2 right-2">
        <Mascot state="walking" pose="sit" size={104} glow />
      </div>
    </div>
  );
}
