import { describe, expect, it } from "vitest";
import { nearest, stepIndex, edges, counterText } from "@/lib/carousel";

describe("a strip of screens", () => {
  it("is on the screen nearest the middle of the strip", () => {
    expect(nearest([100, 500, 900], 480)).toBe(1);
    expect(nearest([100, 500, 900], 0)).toBe(0);
    expect(nearest([100, 500, 900], 5000)).toBe(2);
    expect(nearest([900, 500, 100], 120)).toBe(2); // right to left: the same rule
    expect(nearest([], 10)).toBe(0);
  });
  it("steps one screen at a time and stops at the ends", () => {
    expect(stepIndex(0, 1, 4)).toBe(1);
    expect(stepIndex(3, 1, 4)).toBe(3);
    expect(stepIndex(0, -1, 4)).toBe(0);
    expect(stepIndex(2, -1, 4)).toBe(1);
    expect(stepIndex(0, 1, 0)).toBe(0);
  });
  it("knows when it is at an end", () => {
    expect(edges(0, 4)).toEqual({ atStart: true, atEnd: false });
    expect(edges(3, 4)).toEqual({ atStart: false, atEnd: true });
    expect(edges(0, 1)).toEqual({ atStart: true, atEnd: true });
  });
  it("counts in two digits", () => {
    expect(counterText(0, 4)).toBe("01 / 04");
    expect(counterText(11, 12)).toBe("12 / 12");
  });
});
