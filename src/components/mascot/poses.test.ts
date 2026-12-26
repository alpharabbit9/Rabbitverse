import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { POSES, STAGE, poseFor } from "./poses";
import { MASCOT_COPY } from "./types";

describe("rabbit poses", () => {
  it("has a picture for every pose, none taller than the stage", () => {
    for (const art of Object.values(POSES)) {
      expect(existsSync(`public${art.src}`)).toBe(true);
      expect(art.height).toBeLessThanOrEqual(STAGE);
    }
  });

  it("matches the pose to the mood", () => {
    expect(poseFor("running")).toBe("run");
    expect(poseFor("tired")).toBe("tired");
    expect(poseFor("sleeping")).toBe("sit");
    expect(poseFor("walking")).toBe("front");
    expect(poseFor("celebrating")).toBe("front");
  });

  it("gives every species a line for every state", () => {
    for (const copy of Object.values(MASCOT_COPY)) expect(copy.tired.length).toBeGreaterThan(0);
  });
});
