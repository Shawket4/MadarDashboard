import { describe, expect, it } from "vitest";
import { activeSection } from "@/lib/spy";

describe("which section the page is on", () => {
  const tops = [{ id: "till", top: -900 }, { id: "inventory", top: -40 }, { id: "counter", top: 620 }];
  it("is the last section whose top has passed the line", () => {
    expect(activeSection(tops, 160)).toBe("inventory");
    expect(activeSection(tops, 700)).toBe("counter");
  });
  it("is none above the first section", () => {
    expect(activeSection([{ id: "till", top: 400 }], 160)).toBeNull();
    expect(activeSection([], 160)).toBeNull();
  });
  it("does not need the sections in order", () => {
    expect(activeSection([...tops].reverse(), 160)).toBe("inventory");
  });
});
