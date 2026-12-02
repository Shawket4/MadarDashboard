import { describe, expect, it } from "vitest";
import { BEAMS, centreIn, beamPath, lightBand } from "@/lib/beams";

describe("the one-ledger beams", () => {
  it("run from every input to the ledger and from the ledger to every output", () => {
    expect(BEAMS.filter((b) => b.to === "ledger").map((b) => b.from)).toEqual(["till", "ordering", "inventory", "loyalty"]);
    expect(BEAMS.filter((b) => b.from === "ledger").map((b) => b.to)).toEqual(["dashboard", "exports", "basira"]);
  });
  it("measures a node's middle inside the frame", () => {
    expect(centreIn({ left: 110, top: 220, width: 40, height: 20 }, { left: 100, top: 200 })).toEqual({ x: 30, y: 30 });
  });
  it("draws a curve between two middles, bowed by its lane", () => {
    expect(beamPath({ x: 0, y: 100 }, { x: 200, y: 100 }, 0)).toBe("M 0,100 Q 100,139 200,100");
    expect(beamPath({ x: 0, y: 100 }, { x: 200, y: 100 }, 3)).toBe("M 0,100 Q 100,61 200,100");
  });
  it("slides a band of light from start to end", () => {
    const a = { x: 0, y: 0 };
    const b = { x: 100, y: 50 };
    expect(lightBand(a, b, 0)).toEqual({ x1: 0, y1: 0, x2: -30, y2: -15 });
    expect(lightBand(a, b, 1)).toEqual({ x1: 100, y1: 50, x2: 70, y2: 35 });
  });
});
