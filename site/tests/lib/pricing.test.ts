import { describe, expect, it } from "vitest";
import { TERMS, MONTHS, PLAN_KEYS, PLAN_PRICES, DEFAULT_PACKAGE, packageOf, packageValue, parsePackage, fromPrice, allPrices } from "@/lib/pricing";

describe("pricing", () => {
  it("has two plans and four terms", () => {
    expect(PLAN_KEYS).toEqual(["essential", "advanced"]);
    expect(TERMS).toEqual(["monthly", "three", "six", "year"]);
    expect(MONTHS).toEqual({ monthly: 1, three: 3, six: 6, year: 12 });
  });
  it("carries the price list", () => {
    expect(PLAN_PRICES.essential).toEqual({ monthly: 3000, three: 8500, six: 16000, year: 30000 });
    expect(PLAN_PRICES.advanced).toEqual({ monthly: 3500, three: 10000, six: 19000, year: 35000 });
  });
  it("works a package out: its total, the month's share and what it saves", () => {
    expect(packageOf("essential", "monthly")).toEqual({ value: "essential-monthly", plan: "essential", term: "monthly", total: 3000, perMonth: null, save: 0 });
    expect(packageOf("advanced", "six")).toEqual({ value: "advanced-six", plan: "advanced", term: "six", total: 19000, perMonth: 3167, save: 2000 });
    expect(packageOf("essential", "year")).toMatchObject({ total: 30000, perMonth: 2500, save: 6000 });
    expect(packageOf("essential", "three")).toMatchObject({ perMonth: 2833, save: 500 });
  });
  it("a longer term never costs more a month, and never saves less", () => {
    for (const plan of PLAN_KEYS) {
      let last = Infinity;
      let saved = -1;
      for (const term of TERMS) {
        const p = packageOf(plan, term);
        const monthly = p.total / MONTHS[term];
        expect(monthly).toBeLessThanOrEqual(last);
        expect(p.save).toBeGreaterThanOrEqual(saved);
        last = monthly;
        saved = p.save;
      }
    }
  });
  it("Advanced costs more than Essential on every term", () => {
    for (const term of TERMS) expect(PLAN_PRICES.advanced[term]).toBeGreaterThan(PLAN_PRICES.essential[term]);
  });
  it("opens on Advanced Operation for 6 months (owner)", () => {
    expect(DEFAULT_PACKAGE).toEqual({ plan: "advanced", term: "six" });
  });
  it("names a package and reads the name back", () => {
    expect(packageValue("essential", "year")).toBe("essential-year");
    expect(parsePackage("essential-year")).toEqual({ plan: "essential", term: "year" });
    for (const bad of ["", "essential", "gold-year", "essential-decade", "essential-year-x"]) expect(parsePackage(bad)).toBeNull();
  });
  it("gives the lowest monthly price as the 'from' price", () => {
    expect(fromPrice()).toBe(3000);
  });
  it("lists every price once, for the copy's fact check", () => {
    expect(allPrices().sort((a, b) => a - b)).toEqual([3000, 3500, 8500, 10000, 16000, 19000, 30000, 35000]);
  });
});
