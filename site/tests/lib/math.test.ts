import { describe, expect, it } from "vitest";
import { clamp, lerp, progress, staggerDelays, countAt, clockText, clockAt, parseTime, easeOutExpo } from "@/lib/math";

describe("motion maths", () => {
  it("clamps, mixes and measures", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(lerp(10, 20, 0.5)).toBe(15);
    expect(progress(15, 10, 20)).toBe(0.5);
    expect(progress(99, 10, 20)).toBe(1);
    expect(progress(1, 10, 20)).toBe(0);
    expect(progress(5, 5, 5)).toBe(1);
  });
  it("staggers a group a step apart, the whole run capped", () => {
    expect(staggerDelays(3, 0.07, 0.35)).toEqual([0, 0.07, 0.14]);
    const many = staggerDelays(10, 0.07, 0.35);
    expect(many[9]).toBeCloseTo(0.315, 6);
    expect(Math.max(...many)).toBeLessThanOrEqual(0.35);
    expect(staggerDelays(0, 0.07, 0.35)).toEqual([]);
    expect(staggerDelays(1, 0.07, 0.35)).toEqual([0]);
  });
  it("eases out: fast first, landing exactly", () => {
    expect(easeOutExpo(0)).toBe(0);
    expect(easeOutExpo(1)).toBe(1);
    expect(easeOutExpo(0.5)).toBeGreaterThan(0.9);
  });
  it("counts a figure up from zero to exactly its value", () => {
    expect(countAt(32, 0, 2)).toBe("0.00");
    expect(countAt(32, 1, 2)).toBe("32.00");
    expect(countAt(70.9, 1, 1)).toBe("70.9");
    expect(countAt(3000, 1, 0)).toBe("3,000");
    const mid = Number(countAt(190, 0.3, 2));
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(190);
    expect(countAt(190, 2, 2)).toBe("190.00");
  });
  it("writes a clock, and runs it up to its hour in steps of five minutes", () => {
    expect(clockText(7 * 60)).toBe("07:00");
    expect(clockText(23 * 60 + 30)).toBe("23:30");
    expect(clockText(24 * 60 + 5)).toBe("00:05");
    expect(clockAt("07:00", 0)).toBe("04:00");
    expect(clockAt("07:00", 1)).toBe("07:00");
    expect(clockAt("23:30", 1)).toBe("23:30");
    expect(clockAt("01:00", 0)).toBe("00:00");
    expect(clockAt("07:00", 0.5)).toMatch(/^0[4-7]:[0-5][05]$/);
  });
  it("reads a CSS time as seconds", () => {
    expect(parseTime("0.95s")).toBe(0.95);
    expect(parseTime("70ms")).toBeCloseTo(0.07, 10);
    expect(parseTime(" 1.2s ")).toBe(1.2);
    expect(parseTime("")).toBeNaN();
    expect(parseTime("fast")).toBeNaN();
  });
});
