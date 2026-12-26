"use client";

/*
  The safe way to put the 3D scene on a page.

  Three.js is large, so it loads in its own chunk, only in the browser, only once
  the scene is near the viewport. Anything that goes wrong — no WebGL, a lost
  context, a failed chunk — shows `fallback`, and the page around it is
  unaffected: the scene never carries information that isn't also in text.
*/

import { Component, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import type { VerseSceneProps } from "./verse-scene";

const Scene = dynamic(() => import("./verse-scene"), { ssr: false });

class SceneBoundary extends Component<{ fallback: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

let webgl: boolean | null = null;
function hasWebGL(): boolean {
  if (webgl === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      webgl = Boolean(gl);
      // Browsers cap live contexts; hand the probe's back straight away.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const never = () => () => {};
const onVisibility = (cb: () => void) => {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
};

export function Verse({
  className,
  fallback = null,
  ...scene
}: Omit<VerseSceneProps, "animate"> & { className?: string; fallback?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const reduced = useReducedMotion();
  const supported = useSyncExternalStore(never, hasWebGL, () => false);
  const tabVisible = useSyncExternalStore(onVisibility, () => !document.hidden, () => true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { rootMargin: "120px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden className={cn("relative", className)}>
      {supported && seen ? (
        <SceneBoundary fallback={fallback}>
          <Scene {...scene} animate={near && tabVisible && !reduced} />
        </SceneBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
