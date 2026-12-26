"use client";

import { useEffect, useRef } from "react";

/**
 * Marks the end of a page's content. The moon rises once there is open sky
 * below it, and stays down otherwise — a bright disc behind the glass cards
 * washed out the text on them.
 */
export function SceneEnd() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      ([entry]) => {
        root.dataset.sceneEnd = String(entry.isIntersecting || entry.boundingClientRect.top < 0);
      },
      { rootMargin: "0px 0px -190px 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      delete root.dataset.sceneEnd;
    };
  }, []);
  return <div ref={ref} aria-hidden className="h-px" />;
}
