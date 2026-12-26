import { describe, expect, it } from "vitest";
import { nextMove } from "./next-move";

const good = { productivity: 90, fitness: 90, money: 90, mental: 90, focus: 90, streakDays: 5 };

describe("nextMove", () => {
  it("points at the weakest area", () => {
    expect(nextMove({ ...good, fitness: 20, money: 50 }).href).toBe("/workout");
    expect(nextMove({ ...good, focus: 10 }).href).toBe("/quick-add");
  });
  it("doesn't invent a problem when everything is healthy", () => {
    expect(nextMove(good).text).toContain("good shape");
  });
});
