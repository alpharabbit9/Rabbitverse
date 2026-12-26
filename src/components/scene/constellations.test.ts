import { describe, expect, it } from "vitest";
import { SCENES, sceneFor } from "./constellations";

describe("scenes", () => {
  it("only joins points that exist, inside the box", () => {
    for (const s of Object.values(SCENES)) {
      for (const i of s.lines.flat()) expect(s.points[i]).toBeDefined();
      for (const p of s.points.flat()) expect(p >= 0 && p <= 100).toBe(true);
    }
  });
  it("follows the section, including its sub-pages", () => {
    expect(sceneFor("/projects/new")).toBe("projects");
    expect(sceneFor("/workout/plan")).toBe("workout");
    expect(sceneFor("/")).toBe("verse");
    expect(sceneFor("/settings")).toBe("verse");
  });
});
