import { describe, expect, it } from "vitest";
import { gaze, pupilTransform } from "@/lib/eyes";

describe("the crew's eyes", () => {
  const face = { left: 100, top: 100, width: 100, height: 100 };
  it("look straight ahead at a pointer on the face's middle", () => {
    expect(gaze({ x: 150, y: 145 }, face)).toEqual({ dx: 0, dy: 0 });
  });
  it("turn fully toward a pointer a character's width away, and no further beyond", () => {
    const near = gaze({ x: 250, y: 145 }, face);
    expect(near.dx).toBeCloseTo(1, 5);
    expect(near.dy).toBeCloseTo(0, 5);
    const far = gaze({ x: 2150, y: 145 }, face);
    expect(far.dx).toBeCloseTo(1, 5);
  });
  it("ease toward the middle as the pointer comes close", () => {
    const g = gaze({ x: 170, y: 145 }, face);
    expect(g.dx).toBeGreaterThan(0);
    expect(g.dx).toBeLessThan(0.5);
  });
  it("move at most 3 units across and 2.4 down", () => {
    expect(pupilTransform(1, 1)).toBe("translate(3.00px, 2.40px)");
    expect(pupilTransform(0, 0)).toBe("translate(0.00px, 0.00px)");
    expect(pupilTransform(-0.5, 0)).toBe("translate(-1.50px, 0.00px)");
  });
});
