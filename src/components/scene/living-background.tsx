"use client";

/*
  The place the app happens in: a sky, a moon (a sun in the light theme), hills,
  and the rabbit sitting with its back to us, watching. Each section draws its own constellation and tints the
  hills; the landscape itself stays put, so moving between sections feels like
  turning to look at another part of the same world.

  Decoration only — aria-hidden and never in the way of a click. The glass cards
  blur whatever moves behind them, which is not free, so: motion is limited to
  transform and opacity on a handful of small elements, phones get fewer, and
  everything stops under reduced motion or the switch in Settings. Styles live
  in globals.css under `.rv-scene`.
*/

import { usePathname } from "next/navigation";
import { Icon } from "@/components/icon";
import { useDismissed } from "@/components/guide/use-dismissed";
import { RabbitFigure } from "@/components/mascot/rabbit-figure";
import { SCENES, sceneFor, type SceneKey } from "./constellations";

/** Fixed, scattered star positions: the same on the server and in the browser. */
const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 61.803) % 100,
  y: (i * i * 7.13 + i * 23.7) % 78,
  r: 0.5 + ((i * 37) % 10) / 11,
  o: 0.2 + ((i * 53) % 10) / 18,
}));

const TWINKLES = [
  { x: 27, y: 9 }, { x: 46, y: 16 }, { x: 63, y: 6 }, { x: 91, y: 22 },
  { x: 97, y: 47 }, { x: 23, y: 38 }, { x: 54, y: 58 }, { x: 78, y: 66 },
];

/** Where the icons drift: the page gutters (the sidebar is 18rem wide) and open sky. */
const DRIFT = [
  { x: "58%", y: "14%", size: 26, phone: false },
  { x: "calc(100% - 2.15rem)", y: "31%", size: 24, phone: false },
  { x: "18.3rem", y: "44%", size: 24, phone: false },
  { x: "calc(100% - 2.15rem)", y: "63%", size: 24, phone: false },
  { x: "18.3rem", y: "72%", size: 24, phone: false },
  { x: "42%", y: "76%", size: 28, phone: true },
];

function Constellation({ scene }: { scene: SceneKey }) {
  const { points, lines } = SCENES[scene];
  return (
    <svg viewBox="-4 -4 108 108" className="rv-constellation" data-scene={scene}>
      {lines.map((line, i) => (
        <polyline
          key={i}
          points={line.map((p) => points[p].join(",")).join(" ")}
          pathLength={1}
          className="rv-constellation-line"
        />
      ))}
      {points.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={3} className="rv-constellation-halo" />
          <circle cx={x} cy={y} r={i % 3 === 0 ? 1.5 : 1.05} className="rv-constellation-star" />
        </g>
      ))}
    </svg>
  );
}

export function LivingBackground() {
  const scene = sceneFor(usePathname());
  const [still] = useDismissed("scene-motion");

  return (
    <div
      aria-hidden
      className="rv-scene"
      data-still={still ? "" : undefined}
      style={{ "--scene": SCENES[scene].accent } as React.CSSProperties}
    >
      <svg className="rv-stars">
        {STARS.map((s, i) => (
          <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} opacity={s.o} />
        ))}
      </svg>
      {TWINKLES.map((t, i) => (
        <span
          key={i}
          className="rv-twinkle"
          data-extra={i > 3 ? "" : undefined}
          style={{ left: `${t.x}%`, top: `${t.y}%`, animationDelay: `${i * -1.7}s` }}
        />
      ))}
      <span className="rv-shooting" />

      {/* Keyed, so entering a section draws its constellation afresh. */}
      <div key={scene} className="rv-section-sky">
        <Constellation scene={scene} />
        {DRIFT.map((d, i) => (
          <span
            key={i}
            className="rv-drift"
            data-extra={d.phone ? undefined : ""}
            style={{ left: d.x, top: d.y, animationDelay: `${i * -4.3}s`, animationDuration: `${17 + i * 2}s` }}
          >
            <Icon name={SCENES[scene].icons[i]} size={d.size} strokeWidth={1.4} />
          </span>
        ))}
      </div>

      <div className="rv-land">
        <span className="rv-moon" />
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none" className="rv-hills">
          <path className="rv-hill-far" d="M0 120 C 160 60 300 50 460 100 S 760 150 940 100 S 1170 165 1260 150 S 1390 100 1440 90 V240 H0Z" />
          <path className="rv-hill-mid" d="M0 150 C 200 180 360 100 600 135 S 960 190 1120 150 S 1340 150 1440 135 V240 H0Z" />
          <path className="rv-hill-near" d="M0 195 C 240 150 480 225 760 195 S 1120 130 1240 130 S 1400 158 1440 172 V240 H0Z" />
        </svg>
        <span className="rv-rabbit">
          <RabbitFigure pose="gaze" size={150} />
        </span>
      </div>
    </div>
  );
}
