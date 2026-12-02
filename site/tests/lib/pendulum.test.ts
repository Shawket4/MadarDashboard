import { describe, expect, it } from "vitest";
import { stepSwing, atRest, angleTo, HANGING, type Swing } from "@/lib/pendulum";

const run = (s: Swing, seconds: number, held = false) => {
  for (let t = 0; t < seconds; t += 1 / 60) s = stepSwing(s, 1 / 60, held);
  return s;
};

describe("a badge on its lanyard", () => {
  it("hangs still when nothing moves it", () => {
    expect(atRest(HANGING)).toBe(true);
    expect(stepSwing(HANGING, 1 / 60, false)).toEqual(HANGING);
  });
  it("falls in from above and lands at its place", () => {
    const s = run({ ...HANGING, y: -600, falling: true }, 3);
    expect(s.falling).toBe(false);
    expect(s.y).toBe(0);
    expect(s.vy).toBe(0);
  });
  it("swings back toward the middle and dies down", () => {
    const pushed = { ...HANGING, v: 60 };
    const soon = run(pushed, 0.5);
    expect(soon.a).not.toBe(0);
    const later = run(pushed, 30);
    expect(Math.abs(later.a)).toBeLessThan(0.5);
    expect(atRest(run(pushed, 60))).toBe(true);
  });
  it("never swings past 40 degrees", () => {
    let s: Swing = { ...HANGING, v: 2000 };
    for (let i = 0; i < 600; i++) {
      s = stepSwing(s, 1 / 60, false);
      expect(Math.abs(s.a)).toBeLessThanOrEqual(40);
    }
  });
  it("stays where a hand holds it", () => {
    const s = stepSwing({ ...HANGING, a: 20, v: 0 }, 1 / 60, true);
    expect(s.a).toBe(20);
  });
  it("copes with a long frame without flying off", () => {
    const s = stepSwing({ ...HANGING, a: 10, v: 0 }, 5, false);
    expect(Number.isFinite(s.a)).toBe(true);
    expect(Math.abs(s.a)).toBeLessThanOrEqual(40);
  });
  it("turns a hand's place into an angle about the lanyard's top", () => {
    expect(angleTo(100, 0, 100, 200)).toBe(0);
    expect(angleTo(100, 0, 200, 100)).toBeCloseTo(38, 5); // 45°, held to 38
    expect(angleTo(100, 0, 0, 100)).toBeCloseTo(-38, 5);
    expect(angleTo(100, 0, 110, 100)).toBeCloseTo(5.71, 1);
  });
});
