import { describe, expect, it } from "vitest";
import { fitWithin, storedImagePath } from "./project-image";

const BASE = "https://abc.supabase.co";
const ok = `${BASE}/storage/v1/object/public/project-logos/user-1/pic-1.webp`;

describe("fitWithin", () => {
  it("shrinks the longest side and keeps the shape", () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(1000, 4000, 1600)).toEqual({ width: 400, height: 1600 });
  });
  it("never enlarges, and never rounds a side to zero", () => {
    expect(fitWithin(200, 100, 1600)).toEqual({ width: 200, height: 100 });
    expect(fitWithin(10000, 1, 1600).height).toBe(1);
  });
});

describe("storedImagePath", () => {
  it("recognises an image in our bucket", () => {
    expect(storedImagePath(ok, BASE)).toBe("user-1/pic-1.webp");
    expect(storedImagePath(ok, BASE, "user-1")).toBe("user-1/pic-1.webp");
  });
  it("rejects other hosts, buckets, owners and tricks", () => {
    expect(storedImagePath(ok.replace("abc", "evil"), BASE)).toBeNull();
    expect(storedImagePath(ok.replace("project-logos", "other"), BASE)).toBeNull();
    expect(storedImagePath(ok, BASE, "user-2")).toBeNull();
    expect(storedImagePath(ok, BASE, "user")).toBeNull();
    expect(storedImagePath(ok.replace("pic-1", "..%2F..%2Fx"), BASE)).toBeNull();
    expect(storedImagePath("javascript:alert(1)", BASE)).toBeNull();
    expect(storedImagePath(null, BASE)).toBeNull();
  });
});
