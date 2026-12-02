import { describe, expect, it } from "vitest";
import { stickyVisible } from "@/lib/sticky";

describe("the phones' sticky bar", () => {
  const base = { heroVisible: false, closingReached: false, ownActionVisible: false };
  it("shows once the first screen has gone", () => {
    expect(stickyVisible(base)).toBe(true);
    expect(stickyVisible({ ...base, heroVisible: true })).toBe(false);
  });
  it("steps aside from the closing band down", () => {
    expect(stickyVisible({ ...base, closingReached: true })).toBe(false);
  });
  it("never doubles a call to action that is on screen", () => {
    expect(stickyVisible({ ...base, ownActionVisible: true })).toBe(false);
  });
});
