/** The tax report's taxable-sales figure (sweep WEB-U17). */
import { describe, expect, it } from "vitest";

import { taxableSales } from "./tax-report-page";

describe("taxableSales", () => {
  it("uses the server's figure without the VAT when it sends one", () => {
    // An inclusive sale: subtotal 11 400 holds 1 400 of tax; the base is 10 000.
    expect(taxableSales({ subtotal: 11_400, discount_amount: 0, taxable_sales_net: 10_000 })).toEqual({ value: 10_000, net: true });
  });

  it("a zero from the server is a figure, not a missing one", () => {
    expect(taxableSales({ subtotal: 500, discount_amount: 0, taxable_sales_net: 0 })).toEqual({ value: 0, net: true });
  });

  it("falls back to subtotal minus discount on an older server", () => {
    expect(taxableSales({ subtotal: 11_400, discount_amount: 400 })).toEqual({ value: 11_000, net: false });
    expect(taxableSales({ subtotal: 11_400, discount_amount: 400, taxable_sales_net: null })).toEqual({ value: 11_000, net: false });
  });
});
