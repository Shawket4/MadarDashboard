import { describe, expect, it } from "vitest";

import { needsUnitsPer, parseDays, purchaseUnitsFor, returnTotal, returnValue, returnableQty } from "./price-lines";

describe("price-lines helpers", () => {
  it("offers the unit family plus the pack, and asks the factor only for a stranger unit", () => {
    const flour = { unit: "g", pack_unit: "sack" };
    expect(purchaseUnitsFor(flour)).toEqual(expect.arrayContaining(["g", "kg", "sack"]));
    expect(needsUnitsPer(flour, "kg")).toBe(false);
    expect(needsUnitsPer(flour, "sack")).toBe(false);
    expect(needsUnitsPer(flour, "pallet")).toBe(true);
    expect(needsUnitsPer(flour, "")).toBe(false);
  });

  it("parses lead days as a whole number 0..365", () => {
    expect(parseDays("3")).toBe(3);
    expect(parseDays("0")).toBe(0);
    expect(parseDays("366")).toBeNull();
    expect(parseDays("1.5")).toBeNull();
    expect(parseDays("")).toBeNull();
  });

  it("caps a return at received minus earlier returns", () => {
    expect(returnableQty({ quantity: 30, returned_qty: 6 })).toBe(24);
    expect(returnableQty({ quantity: 30 })).toBe(30);
    expect(returnableQty({ quantity: 30, returned_qty: 30 })).toBe(0);
  });

  it("values a return at the delivery's exact unit cost, and sums |line_cost|", () => {
    expect(returnValue({ unit_cost_exact: 3500, quantity: 30 }, 6)).toBe(21000);
    expect(returnValue({ unit_cost_exact: 4.5, quantity: 2000 }, 3)).toBe(14);
    expect(returnTotal({ lines: [{ line_cost: -21000 }, { line_cost: -500 }] as never })).toBe(21500);
  });
});
