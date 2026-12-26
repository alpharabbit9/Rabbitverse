"use client";

import { Button } from "@/components/ui/button";
import { useDismissed } from "@/components/guide/use-dismissed";

/** Lets anyone stop the background moving; remembered on this device. */
export function SceneMotionToggle() {
  const [still, setStill] = useDismissed("scene-motion");
  const on = still !== true;
  return (
    <Button size="sm" role="switch" aria-checked={on} aria-label="Moving background" selected={on} onClick={() => setStill(on)} faceClassName="min-w-14 px-3 py-2">
      {on ? "On" : "Off"}
    </Button>
  );
}
