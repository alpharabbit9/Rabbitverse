/*
  RabbitFigure — the character itself: one pose, its shadow, and movement that
  suits it. No hooks and no "use client", so a server page (offline, 404) can
  draw it as well.

  Movement is CSS under `.rv-bun` in globals.css: the runner bounds along with
  dust behind it, the sitter breathes and blinks, the tired one sags and puffs,
  a celebration is the standing rabbit jumping. Reduced motion stops all of it.
*/
import { cn } from "@/lib/utils";
import { POSES, STAGE, type RabbitPose } from "./poses";

export function RabbitFigure({
  pose,
  size = 120,
  celebrate = false,
  flip = false,
  className,
}: {
  pose: RabbitPose;
  /** Height in px of the tallest pose; shorter poses keep their true scale. */
  size?: number;
  celebrate?: boolean;
  /** Face the other way. */
  flip?: boolean;
  className?: string;
}) {
  const art = POSES[pose];
  const k = size / STAGE;

  return (
    <span
      aria-hidden
      className={cn("rv-bun", className)}
      data-pose={pose}
      data-celebrate={celebrate ? "" : undefined}
      style={
        {
          width: Math.round(art.width * k),
          height: Math.round(art.height * k),
          "--u": `${size / 120}px`,
          transform: flip ? "scaleX(-1)" : undefined,
        } as React.CSSProperties
      }
    >
      <span className="rv-bun-shadow" />
      {pose === "run" && (
        <>
          <i className="rv-bun-dust" />
          <i className="rv-bun-dust" />
          <i className="rv-bun-dust" />
        </>
      )}
      <span className="rv-bun-body">
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; must also work offline */}
        <img src={art.src} width={art.width} height={art.height} alt="" draggable={false} decoding="async" />
        {art.eyes.length > 0 && (
          <svg viewBox={`0 0 ${art.width} ${art.height}`}>
            {art.eyes.map(([cx, cy, rx, ry, tilt], i) => (
              <g key={i} transform={`rotate(${tilt} ${cx} ${cy})`}>
                <g className="rv-bun-lid">
                  <ellipse cx={cx} cy={cy} rx={rx + 2} ry={ry + 2} fill="#eeebee" />
                  <path
                    d={`M${cx - rx} ${cy + ry * 0.5} Q${cx} ${cy + ry * 1.15} ${cx + rx} ${cy + ry * 0.5}`}
                    fill="none"
                    stroke="#3a3743"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            ))}
          </svg>
        )}
      </span>
      {pose === "tired" && (
        <>
          <i className="rv-bun-puff" />
          <i className="rv-bun-puff" />
        </>
      )}
      {celebrate && [0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="rv-bun-spark" />)}
    </span>
  );
}
