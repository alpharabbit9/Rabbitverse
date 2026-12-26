"use client";

/*
  LifeVerse — why the Life Score is what it is, and what would move it next.

  The list is the content: each area's own 0–100, what that number measures, and
  a way in. The 3D scene beside it is the same four numbers as moons. Pointing at
  either lights up the other.
*/

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { Panel } from "@/components/dashboard/panel";
import { ButtonLink } from "@/components/ui/button";
import { Verse } from "@/components/three/verse";
import type { LifeSignals } from "@/lib/life-score";
import { nextMove } from "@/lib/next-move";
import { SECTION_META } from "@/lib/nav";
import type { SectionKey } from "@/lib/types";
import { cn } from "@/lib/utils";

const AREAS: { key: SectionKey; href: string; signal: keyof LifeSignals; measures: string }[] = [
  { key: "projects", href: "/projects", signal: "productivity", measures: "Progress on active projects" },
  { key: "workout", href: "/workout", signal: "fitness", measures: "Workouts this week" },
  { key: "expenses", href: "/expenses", signal: "money", measures: "Spending against your cap" },
  { key: "mental", href: "/mental-health", signal: "mental", measures: "How your days have felt" },
];

export function LifeVerse({ signals, score, label }: { signals: LifeSignals; score: number; label: string }) {
  const router = useRouter();
  const [active, setActive] = useState<string | null>(null);
  const move = nextMove(signals);

  return (
    <Panel title="Your verse" subtitle="Each moon is one part of your life. The bigger and brighter it is, the better it's going.">
      <div className="grid items-center gap-5 lg:grid-cols-2">
        <div className="relative">
          <Verse
            className="h-64 sm:h-80"
            active={active}
            onActive={setActive}
            onSelect={(key) => router.push(AREAS.find((a) => a.key === key)?.href ?? "/")}
            moons={AREAS.map((a) => ({
              key: a.key,
              score: Math.round(signals[a.signal]),
              color: SECTION_META[a.key].heatColor,
            }))}
            fallback={
              <div className="grid h-full place-items-center">
                <div className="size-36 rounded-full bg-gradient-to-br from-accent-purple to-accent-blue opacity-70" />
              </div>
            }
          />
          <p className="pointer-events-none absolute left-0 top-0">
            <span className="number-display block text-4xl font-bold leading-none">{score}</span>
            <span className="mt-1 block text-xs text-fg-secondary">Life Score · {label}</span>
          </p>
        </div>

        <div>
          <ul className="space-y-1">
            {AREAS.map((a) => {
              const meta = SECTION_META[a.key];
              const value = Math.round(signals[a.signal]);
              return (
                <li key={a.key}>
                  <Link
                    href={a.href}
                    onPointerEnter={() => setActive(a.key)}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(a.key)}
                    onBlur={() => setActive(null)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                      active === a.key && "bg-card-hover",
                    )}
                  >
                    <Icon name={meta.icon} size={18} className="shrink-0" style={{ color: meta.accent }} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-medium">{meta.label}</span>
                        <span className="text-sm font-semibold tabular-nums">{value}</span>
                      </span>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-card-hover">
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${Math.max(2, Math.min(100, value))}%`, background: meta.accent }}
                        />
                      </span>
                      <span className="mt-1 block text-xs text-fg-muted">{a.measures}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-border px-3.5 py-3">
            <p className="min-w-0 flex-1 basis-52 text-sm">
              <span className="font-semibold">Best next move: </span>
              <span className="text-fg-secondary">{move.text}</span>
            </p>
            <ButtonLink href={move.href} size="sm" hue={move.hue} faceClassName="px-3 py-2">
              {move.cta}
            </ButtonLink>
          </div>
        </div>
      </div>
    </Panel>
  );
}
