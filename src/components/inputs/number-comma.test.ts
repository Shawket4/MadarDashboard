/**
 * A comma typed as the decimal point is one, never thousands (review N1, the
 * same rule as the Flutter dashboard's `dashNumberText`). "0,5" read as 5 and
 * a cost of "0,004" was refused outright: a comma is the decimal point when it
 * can only be one; well-formed thousands are thousands; a lone comma before
 * exactly three digits ("1,250") is thousands for amounts and refused where a
 * decimal is likelier (a cost per unit); anything else is not a number.
 */
import { describe, expect, it } from "vitest";

import { costPiastresToEgpText, egpTextToCostPiastres } from "@/lib/format";
import { numberText, parseNumber } from "./number";

describe("the comma", () => {
  it("is the decimal point when it can only be one", () => {
    expect(parseNumber("0,5")).toBe(0.5);
    expect(parseNumber("0,004")).toBe(0.004);
    expect(parseNumber("12,5")).toBe(12.5);
    expect(parseNumber("1,2345")).toBe(1.2345);
    expect(parseNumber(",5")).toBe(0.5);
  });

  it("is thousands when well formed", () => {
    expect(parseNumber("1,250")).toBe(1250);
    expect(parseNumber("9,000")).toBe(9000);
    expect(parseNumber("1,250.00")).toBe(1250);
    expect(parseNumber("1,250,000")).toBe(1250000);
    expect(parseNumber("١٬٢٥٠٫٥٠")).toBe(1250.5);
  });

  it("is not a number otherwise", () => {
    for (const bad of ["1,25,0", "0,250.5", "1,2.5", "12,50,0", "1,,5"]) expect(parseNumber(bad), bad).toBeNull();
  });

  it("in a cost: a decimal comma reads, a lone '1,250' is refused", () => {
    expect(numberText("1,250", { refuseAmbiguousComma: true })).toBeNull();
    expect(egpTextToCostPiastres("0,004")).toBe(0.4);
    expect(egpTextToCostPiastres("0,5")).toBe(50);
    expect(egpTextToCostPiastres("1,250.5")).toBe(125050);
    expect(egpTextToCostPiastres("1,250")).toBeNull();
  });

  // Review N5: a stored negative cost keeps its sign on screen.
  it("a negative stored cost shows its sign", () => {
    expect(costPiastresToEgpText(-40)).toBe("-0.4");
  });
});
