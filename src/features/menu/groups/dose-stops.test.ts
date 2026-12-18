/**
 * Named stops, as the dashboard checks them before the server does: the same
 * rule as madar-shared's `dose::fits` and `stops_problem` (the cases are the
 * server's own `stops_are_tidied_checked_and_kept_least_first`).
 */
import { describe, expect, it } from "vitest";

import {
  MOST_STOPS,
  STOP_MESSAGES,
  exactTicks,
  sameStops,
  stopFits,
  stopIssues,
  stopMisfit,
  stopName,
  stopsBody,
  stopsDraftOf,
  stopsLine,
  type StopDraft,
} from "./dose-stops";

/** The sugar dial: 0 to 4 tsp in halves. */
const SUGAR = { min: 0, max: 4, step: 0.5, decimals: 1 };
const row = (label: string, amount: number | null, label_ar = ""): StopDraft => ({ label, label_ar, amount });
const issues = (rows: StopDraft[], rule = SUGAR) =>
  stopIssues(rule, rows, STOP_MESSAGES, (n) => String(n)).map((i) => [i.index, i.field, i.message]);

describe("where a stop may sit (dose::fits)", () => {
  it("inside the range and on the step counted from the least", () => {
    for (const n of [0, 0.5, 1, 2, 4]) expect(stopFits(SUGAR, n)).toBe(true);
    expect(stopMisfit(SUGAR, 4.5)).toBe("range");
    expect(stopMisfit(SUGAR, -0.5)).toBe("range");
    expect(stopMisfit(SUGAR, 0.7)).toBe("step");
    // Finer than the dial's decimals: no tick to rest on.
    expect(stopMisfit(SUGAR, 0.25)).toBe("step");
  });

  it("counts the step from the least, not from zero", () => {
    const r = { min: 7, max: 22, step: 2, decimals: 0 };
    expect(stopFits(r, 9)).toBe(true);
    expect(stopFits(r, 8)).toBe(false);
    expect(stopFits(r, 21)).toBe(true);
    expect(stopFits(r, 22)).toBe(false);
  });

  it("is exact in ticks: 0.1 + 0.2 is a tenth's three ticks", () => {
    expect(exactTicks(1, 0.1 + 0.2)).toBe(3);
    expect(exactTicks(1, 17.5)).toBe(175);
    expect(exactTicks(0, 17.5)).toBeNull();
    expect(exactTicks(1, Number.NaN)).toBeNull();
    expect(stopFits({ min: 0, max: 1, step: 0.1, decimals: 1 }, 0.1 + 0.2)).toBe(true);
  });
});

describe("what a list may not be (dose::stops_problem), each beside its field", () => {
  it("takes a good list, and an empty one", () => {
    expect(issues([row("Sada", 0, "سادة"), row("Mazboot", 1, "مظبوط")])).toEqual([]);
    expect(issues([])).toEqual([]);
  });

  it("refuses a stop off the dial, unnamed, too long, without an amount, or on another's amount", () => {
    expect(issues([row("Too much", 4.5)])).toEqual([[0, "amount", "Must be between 0 and 4."]]);
    expect(issues([row("Off the step", 0.7)])).toEqual([[0, "amount", "Must be on the dial's step of 0.5."]]);
    expect(issues([row("Finer than the dial", 0.25)])).toEqual([[0, "amount", "Must be on the dial's step of 0.5."]]);
    expect(issues([row("  ", 1)])).toEqual([[0, "label", "Each stop needs a name."]]);
    expect(issues([row("x".repeat(41), 1)])).toEqual([[0, "label", "40 characters at most."]]);
    expect(issues([row("ok", 1, "س".repeat(41))])).toEqual([[0, "label_ar", "40 characters at most."]]);
    expect(issues([row("ok", null)])).toEqual([[0, "amount", "Enter a number."]]);
    expect(issues([row("A", 1), row("B", 1)])).toEqual([[1, "amount", "Another stop is on this amount."]]);
  });

  it("40 characters is a name, counted as a reader counts them", () => {
    expect(issues([row("x".repeat(40), 1, "س".repeat(40))])).toEqual([]);
  });

  it("at most 12", () => {
    const many = Array.from({ length: MOST_STOPS + 1 }, (_, i) => row(`S${i}`, i * 0.5, ""));
    const r = { ...SUGAR, max: 10 };
    expect(issues(many.slice(0, MOST_STOPS), r)).toEqual([]);
    expect(issues(many, r)).toEqual([[null, null, "A dial has at most 12 named stops."]]);
  });
});

describe("the list on the wire", () => {
  it("is least first, names trimmed, a blank Arabic name left out", () => {
    expect(stopsBody([row(" Mazboot ", 1, " مظبوط "), row("Sada", 0, "  ")])).toEqual([
      { label: "Sada", amount: 0 },
      { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
    ]);
  });

  it("reads a stored list back as rows", () => {
    expect(stopsDraftOf([{ label: "Sada", amount: 0 }, { label: "Mazboot", label_ar: "مظبوط", amount: 1 }])).toEqual([
      row("Sada", 0, ""),
      row("Mazboot", 1, "مظبوط"),
    ]);
    expect(stopsDraftOf(null)).toEqual([]);
  });

  it("knows two lists that say the same thing", () => {
    const a = [{ label: "Sada", amount: 0 }, { label: "Mazboot", label_ar: "مظبوط", amount: 1 }];
    expect(sameStops(a, [...a].reverse())).toBe(true);
    expect(sameStops([{ label: "Sada", label_ar: "", amount: 0 }], [{ label: "Sada", amount: 0 }])).toBe(true);
    expect(sameStops(a, a.slice(1))).toBe(false);
    expect(sameStops(undefined, [])).toBe(true);
  });

  it("a stop's name in a language: Arabic where there is one", () => {
    const s = { label: "Mazboot", label_ar: "مظبوط" };
    expect(stopName(s, "ar")).toBe("مظبوط");
    expect(stopName(s, "en")).toBe("Mazboot");
    expect(stopName({ label: "Mazboot", label_ar: " " }, "ar")).toBe("Mazboot");
    expect(stopsLine([{ ...s, amount: 1 }, { label: "Ziyada", amount: 2 }], "en", (n) => `${n} tsp`)).toBe("Mazboot 1 tsp · Ziyada 2 tsp");
  });
});
