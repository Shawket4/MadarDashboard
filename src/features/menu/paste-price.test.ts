/**
 * Pasting items from a spreadsheet: Excel copies the price as DISPLAYED,
 * "1,250.00". `parseFloat` stops at the comma, so the bakery's 1,250 cake was
 * created at EGP 1.00, and an Arabic-digit price was refused (sweep WEB-20).
 * The paste reads prices with the number fields' own parser.
 */
import { describe, expect, it } from "vitest";

import { pastedPricePiastres } from "./paste-price";

describe("pastedPricePiastres", () => {
  it("reads grouped and Arabic-digit prices", () => {
    expect(pastedPricePiastres("1,250.00")).toBe(125_000);
    expect(pastedPricePiastres("١٢٥")).toBe(12_500);
    expect(pastedPricePiastres("١٬٢٥٠٫٥٠")).toBe(125_050);
    expect(pastedPricePiastres(" 12.5 ")).toBe(1_250);
    expect(pastedPricePiastres("0")).toBe(0);
  });

  it("refuses what is not a price", () => {
    for (const bad of ["", "abc", "-1", "12abc", "1.2.3", undefined]) expect(pastedPricePiastres(bad), String(bad)).toBeNull();
  });
});
