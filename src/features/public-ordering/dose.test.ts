/**
 * The storefront's dose helper: ticks to what a customer reads, and where the
 * dial may stand. It mirrors madar-shared's `madar_catalog::dose` (`format`,
 * `from_ticks`, `clamp`, `default_for`, `option_of`), which the wasm package
 * does not export; the cases below are that module's own.
 */
import { describe, expect, it } from "vitest";

import vectors from "@/lib/dose_vectors.json";

import {
  cartDoseText,
  doseText,
  fitsTicks,
  fmtShort,
  fmtTicks,
  holdFor,
  holdTicks,
  itemDoses,
  lineName,
  maxTicks,
  soldTicks,
  startTicks,
  stepTicks,
  stopsFor,
  ticksToAmount,
  unitIn,
  wasDialled,
  writtenText,
  type DoseRule,
} from "./dose";

const rule = (over: Partial<DoseRule> = {}): DoseRule => ({ min: 0, max: 220, step: 5, default: 180, by_size: [], unit: "g", decimals: 1, ...over });

describe("ticks, as a person reads them", () => {
  it("18 at whole numbers; 17.5 and 18.0 at one decimal", () => {
    expect(fmtTicks(18, 0)).toBe("18");
    expect(fmtTicks(175, 1)).toBe("17.5");
    expect(fmtTicks(180, 1)).toBe("18.0");
    expect(fmtTicks(0, 1)).toBe("0.0");
    expect(fmtTicks(5, 1)).toBe("0.5");
    expect(fmtTicks(0, 0)).toBe("0");
  });

  it("never drifts: every tenth from 0 to 100 reads exactly", () => {
    for (let t = 0; t <= 1000; t++) {
      expect(fmtTicks(t, 1)).toBe(`${Math.floor(t / 10)}.${t % 10}`);
      expect(String(ticksToAmount(t, 1))).toBe(t % 10 === 0 ? String(t / 10) : `${Math.floor(t / 10)}.${t % 10}`);
    }
    // 0.1 × 3 is 0.30000000000000004 in floating point; three ticks are 0.3.
    expect(ticksToAmount(3, 1)).toBe(0.3);
    expect(ticksToAmount(175, 1)).toBe(17.5);
    expect(ticksToAmount(18, 0)).toBe(18);
  });

  it("the line a dose is sold as: the option, the amount, the unit", () => {
    expect(doseText("Coffee", 175, 1, "g")).toBe("Coffee 17.5 g");
    expect(doseText("Coffee", 18, 0, "g")).toBe("Coffee 18 g");
    expect(doseText("Coffee", 180, 1, null)).toBe("Coffee 18.0");
  });
});

describe("where the dial may stand", () => {
  it("holds an amount inside the range, on a step counted from the least, snapping down", () => {
    expect(holdTicks(rule(), 175)).toBe(175);
    expect(holdTicks(rule(), 177)).toBe(175);
    expect(holdTicks(rule(), -5)).toBe(0);
    expect(holdTicks(rule(), 999)).toBe(220);
    expect(holdTicks(rule({ min: 70, step: 20, max: 220 }), 220)).toBe(210);
    expect(holdTicks(rule({ min: 140, max: 140 }), 10)).toBe(140);
    expect(holdTicks(rule({ min: 50, max: 10 }), 30)).toBe(50);
    expect(holdTicks(rule({ step: 0 }), 177)).toBe(177);
  });

  it("starts at the size's own amount, else the group's default, held to the rule", () => {
    const r = rule({ by_size: [{ label: "Small", amount: 140 }, { label: "Large", amount: 999 }] });
    expect(startTicks(r, "Small")).toBe(140);
    expect(startTicks(r, "Large")).toBe(220);
    expect(startTicks(r, "Medium")).toBe(180);
    expect(startTicks(r, null)).toBe(180);
  });

  it("moves one step at a time and stops at the ends", () => {
    expect(stepTicks(rule(), 175, 1)).toBe(180);
    expect(stepTicks(rule(), 175, -1)).toBe(170);
    expect(stepTicks(rule(), 220, 1)).toBe(220);
    expect(stepTicks(rule(), 0, -1)).toBe(0);
    expect(stepTicks(rule(), 175, 5)).toBe(200);
    expect(stepTicks(rule(), 10, -5)).toBe(0);
  });
});

describe("the doses of an item, from the menu's pricing view", () => {
  const amount = { min: 0, max: 220, step: 5, default: 180, by_size: [{ label: "Small", amount: 140 }], unit: "g", decimals: 1 };
  const groups = [
    { id: "g-milk", options: [{ id: "oat", price: 1500, is_active: true }] },
    { id: "g-dose", amount, options: [{ id: "old", price: 0, is_active: false }, { id: "coffee", price: 200, is_active: true }, { id: "decaf", price: 200, is_active: true }] },
  ];

  it("is each group with an amount, selling its first active option", () => {
    expect(itemDoses({ pricing: { id: "latte", groups } })).toEqual([{ groupId: "g-dose", optionId: "coffee", rule: amount }]);
  });

  it("respects the attachment's allow-list", () => {
    const included = [{ ...groups[1], included: ["decaf"] }];
    expect(itemDoses({ pricing: { id: "latte", groups: included } })[0].optionId).toBe("decaf");
  });

  it("a dose group with no option to sell is no dial; nor is a menu with no pricing view", () => {
    expect(itemDoses({ pricing: { id: "latte", groups: [{ id: "g-dose", amount, options: [] }] } })).toEqual([]);
    expect(itemDoses({ pricing: null })).toEqual([]);
    expect(itemDoses({})).toEqual([]);
    expect(itemDoses({ pricing: { id: "latte" } })).toEqual([]);
  });

  it("fills in what a view leaves out, as the rule's own defaults do", () => {
    const [d] = itemDoses({ pricing: { id: "latte", groups: [{ id: "g", amount: { max: 20 }, options: [{ id: "coffee", price: 0, is_active: true }] }] } });
    expect(d.rule).toEqual({ min: 0, max: 20, step: 1, default: 0, by_size: [], unit: null, decimals: 0 });
    // An option that does not say it is active is not sold.
    expect(itemDoses({ pricing: { id: "x", groups: [{ id: "g", amount: { max: 20 }, options: [{ id: "coffee", price: 0 }] }] } })).toEqual([]);
  });
});

/** A rule as dose_vectors.json writes it (what it leaves out takes the rule's own defaults). */
type VectorRule = Partial<DoseRule> & { max: number };
const ruleOf = (r: VectorRule): DoseRule => ({
  min: r.min ?? 0,
  max: r.max,
  step: r.step ?? 1,
  default: r.default ?? 0,
  by_size: r.by_size ?? [],
  unit: r.unit ?? null,
  ...(r.unit_ar ? { unit_ar: r.unit_ar } : {}),
  decimals: r.decimals === 1 ? 1 : 0,
  ...(r.optional ? { optional: true } : {}),
  ...(r.stops?.length ? { stops: r.stops } : {}),
});

describe("madar-shared's dose_vectors.json (src/lib/dose_vectors.json)", () => {
  it.each(vectors.cases.map((c) => [c.name, c] as const))("%s: what is sold (amount / clamp_for / default_for)", (_, c) => {
    expect(soldTicks(ruleOf(c.rule as VectorRule), c.size, c.asked)).toBe(c.amount);
  });

  it.each(vectors.optional.map((c) => [c.name, c] as const))("%s: an optional dose (sold)", (_, c) => {
    expect(soldTicks(ruleOf(c.rule as VectorRule), c.size, c.asked)).toBe(c.sold);
  });

  it.each(vectors.named.map((c) => [c.name, c] as const))("%s: the words a sold dose is written with (line_name)", (_, c) => {
    expect(lineName(c.option, ruleOf(c.rule as VectorRule), c.size, c.ticks, c.lang)).toBe(c.text);
  });

  it.each(vectors.formats.map((c) => [c.text, c] as const))("%s: ticks as a person reads them (format)", (_, c) => {
    expect(fmtTicks(c.ticks, c.decimals)).toBe(c.text);
  });
});

/** Sash's Turkish-coffee sugar: the standard Egyptian levels on a 0 to 4 tsp dial in halves. */
const SUGAR: DoseRule = {
  min: 0,
  max: 40,
  step: 5,
  default: 0,
  by_size: [],
  unit: "tsp",
  decimals: 1,
  optional: true,
  stops: [
    { label: "Sada", label_ar: "سادة", amount: 0 },
    { label: "Ala el-riha", label_ar: "ع الريحة", amount: 5 },
    { label: "Mazboot", label_ar: "مظبوط", amount: 10 },
    { label: "Ziyada", label_ar: "زيادة", amount: 20 },
  ],
};

describe("named stops and an optional dose", () => {
  it("reads optional and the stops from the menu's pricing view, keeping only stops the dial can rest on", () => {
    const amount = {
      ...SUGAR,
      stops: [{ label: "Ziyada", amount: 20 }, { label: "Off the step", amount: 7 }, { label: " ", amount: 15 }, { label: "Too much", amount: 45 }, { label: "Sada", label_ar: "سادة", amount: 0 }, { label: "Again", amount: 0 }],
    };
    const [d] = itemDoses({ pricing: { id: "turkish", groups: [{ id: "g-sugar", amount, options: [{ id: "sugar", price: 0, is_active: true }] }] } });
    expect(d.rule.optional).toBe(true);
    expect(d.rule.stops).toEqual([
      { label: "Sada", label_ar: "سادة", amount: 0 },
      { label: "Ziyada", label_ar: null, amount: 20 },
    ]);
  });

  it("a plain dose's view stays exactly as it was: no optional, no stops", () => {
    const [d] = itemDoses({ pricing: { id: "latte", groups: [{ id: "g", amount: { max: 20, stops: [] }, options: [{ id: "coffee", price: 0, is_active: true }] }] } });
    expect(d.rule).toEqual({ min: 0, max: 20, step: 1, default: 0, by_size: [], unit: null, decimals: 0 });
  });

  it("an optional dose untouched sells nothing; Sada (zero) is asked for and sold", () => {
    expect(soldTicks(SUGAR, null, null)).toBeNull();
    expect(soldTicks(SUGAR, null, 0)).toBe(0);
    expect(soldTicks({ ...SUGAR, default: 10 }, null, undefined)).toBeNull();
    // Not optional: nothing said is the size's start, as ever.
    expect(soldTicks({ ...SUGAR, optional: false }, null, null)).toBe(0);
  });

  it("a size's ceiling holds the dial and hides the stops above it", () => {
    const r: DoseRule = { ...SUGAR, by_size: [{ label: "Small", amount: 0, max: 10 }] };
    expect(maxTicks(r, "Small")).toBe(10);
    expect(maxTicks(r, "Large")).toBe(40);
    expect(holdFor(r, "Small", 20)).toBe(10);
    expect(stepTicks(r, 10, 1, "Small")).toBe(10);
    expect(stepTicks(r, 10, 1, "Large")).toBe(15);
    expect(stopsFor(r, "Small").map((s) => s.label)).toEqual(["Sada", "Ala el-riha", "Mazboot"]);
    expect(stopsFor(r, "Large").map((s) => s.label)).toEqual(["Sada", "Ala el-riha", "Mazboot", "Ziyada"]);
    expect(stopsFor({ ...r, stops: undefined }, "Large")).toEqual([]);
  });

  it("fits: inside the range and on the step counted from the least", () => {
    expect(fitsTicks(SUGAR, 15)).toBe(true);
    expect(fitsTicks(SUGAR, 7)).toBe(false);
    expect(fitsTicks(SUGAR, 45)).toBe(false);
    expect(fitsTicks({ min: 6, max: 20, step: 2 }, 8)).toBe(true);
    expect(fitsTicks({ min: 6, max: 20, step: 2 }, 9)).toBe(false);
  });

  it("an amount at a stop drops its trailing .0", () => {
    expect(fmtShort(10, 1)).toBe("1");
    expect(fmtShort(5, 1)).toBe("0.5");
    expect(fmtShort(18, 0)).toBe("18");
  });
});

describe("was a kept dose dialled (wasDialled)", () => {
  const r = rule({ by_size: [{ label: "Small", amount: 140 }] });

  it("a line that says so was, whatever its amount", () => {
    expect(wasDialled({ ticks: 140, asked: true }, r, "Small")).toBe(true);
    expect(wasDialled({ ticks: 0, asked: true }, r, "Small")).toBe(true);
  });

  it("one that does not is read from its amount: off the size's start it was dialled, at it not", () => {
    expect(wasDialled({ ticks: 140 }, r, "Small")).toBe(false);
    expect(wasDialled({ ticks: 145 }, r, "Small")).toBe(true);
    expect(wasDialled({ ticks: 180 }, r, null)).toBe(false);
    // An optional sugar opening at 0, kept from before the marker at 0: untouched.
    expect(wasDialled({ ticks: 0 }, rule({ default: 0, optional: true }), null)).toBe(false);
  });

  it("without a rule (not a dose any more) it was not", () => {
    expect(wasDialled({ ticks: 145 }, undefined, "Small")).toBe(false);
  });
});

describe("a dose in the basket", () => {
  const sugar = { decimals: 1, unit: "tsp", optional: true, stops: SUGAR.stops };
  it("a named stop reads as the sale records it, in the reader's language", () => {
    expect(cartDoseText("Sugar", { ...sugar, ticks: 10 }, "en")).toBe("Sugar: Mazboot (1 tsp)");
    expect(cartDoseText("سكر", { ...sugar, ticks: 20 }, "ar")).toBe("سكر: زيادة (2 tsp)");
    expect(cartDoseText("Sugar", { ...sugar, ticks: 15 }, "en")).toBe("Sugar: 1.5 tsp");
  });

  it("an optional zero is a line (Sada); a zero that is not optional is none, named stops or not", () => {
    expect(cartDoseText("Sugar", { ...sugar, ticks: 0 }, "en")).toBe("Sugar: Sada (0 tsp)");
    expect(cartDoseText("Coffee", { ticks: 0, decimals: 1, unit: "g" }, "en")).toBeNull();
    // The sale makes no line for it (price_options: none at zero except an optional dose's).
    expect(cartDoseText("Sugar", { ...sugar, optional: undefined, ticks: 0 }, "en")).toBeNull();
    expect(cartDoseText("Sugar", { ...sugar, optional: undefined, ticks: 10 }, "en")).toBe("Sugar: Mazboot (1 tsp)");
  });

  it("a plain dose reads as it always did here", () => {
    expect(cartDoseText("Coffee", { ticks: 175, decimals: 1, unit: "g" }, "en")).toBe("Coffee 17.5 g");
    expect(cartDoseText("Coffee", { ticks: 175, decimals: 1, unit: "g" }, "ar")).toBe(doseText("Coffee", 175, 1, "g"));
  });

  it("an Arabic basket reads the unit's Arabic word where the rule has one; English reads the unit", () => {
    const named = { ...sugar, unit_ar: "معلقة" };
    expect(cartDoseText("سكر", { ...named, ticks: 10 }, "ar")).toBe("سكر: مظبوط (1 معلقة)");
    expect(cartDoseText("سكر", { ...named, ticks: 0 }, "ar-EG")).toBe("سكر: سادة (0 معلقة)");
    expect(cartDoseText("سكر", { ...named, ticks: 15 }, "ar")).toBe("سكر: 1.5 معلقة");
    expect(cartDoseText("Sugar", { ...named, ticks: 10 }, "en")).toBe("Sugar: Mazboot (1 tsp)");
    // A plain dose too ("Coffee 17.5 g" as ever, in Arabic with its Arabic word).
    expect(cartDoseText("قهوة", { ticks: 175, decimals: 1, unit: "g", unit_ar: "جم" }, "ar")).toBe("قهوة 17.5 جم");
    expect(cartDoseText("Coffee", { ticks: 175, decimals: 1, unit: "g", unit_ar: "جم" }, "en")).toBe("Coffee 17.5 g");
  });

  it("a line kept from before the Arabic word (no unit_ar) still reads, with the unit", () => {
    expect(cartDoseText("سكر", { ...sugar, ticks: 10 }, "ar")).toBe("سكر: مظبوط (1 tsp)");
  });
});

describe("the unit's Arabic word (unit_ar)", () => {
  const view = (amount: object) => itemDoses({ pricing: { id: "turkish", groups: [{ id: "g-sugar", amount, options: [{ id: "sugar", price: 0, is_active: true }] }] } })[0].rule;

  it("is read from the menu's pricing view, trimmed; a blank one is none, and none is left out", () => {
    expect(view({ ...SUGAR, unit_ar: " معلقة " }).unit_ar).toBe("معلقة");
    expect(view({ ...SUGAR, unit_ar: "  " })).not.toHaveProperty("unit_ar");
    expect(view({ ...SUGAR, unit_ar: null })).not.toHaveProperty("unit_ar");
    expect(view(SUGAR)).not.toHaveProperty("unit_ar");
  });

  it("unit_in: the Arabic word in Arabic, else the unit; English always reads the unit", () => {
    const r = { unit: "tsp", unit_ar: "معلقة" };
    expect(unitIn(r, "ar")).toBe("معلقة");
    expect(unitIn(r, "ar-EG")).toBe("معلقة");
    expect(unitIn(r, "AR")).toBe("معلقة");
    expect(unitIn(r, "en")).toBe("tsp");
    expect(unitIn(r, "fr")).toBe("tsp");
    expect(unitIn({ unit: "tsp" }, "ar")).toBe("tsp");
    expect(unitIn({ unit: "tsp", unit_ar: " " }, "ar")).toBe("tsp");
    expect(unitIn({ unit: null, unit_ar: "معلقة" }, "ar")).toBe("معلقة");
    expect(unitIn({ unit: null, unit_ar: "معلقة" }, "en")).toBeNull();
    expect(unitIn({ unit: " " }, "en")).toBeNull();
  });

  it("line_name and written read it in Arabic only", () => {
    const sugar: DoseRule = { ...SUGAR, unit_ar: "معلقة" };
    expect(lineName("سكر", sugar, null, 10, "ar")).toBe("سكر: مظبوط (1 معلقة)");
    expect(lineName("Sugar", sugar, null, 10, "en")).toBe("Sugar: Mazboot (1 tsp)");
    const grams = rule({ unit_ar: "جم", by_size: [{ label: "Small", amount: 140 }] });
    expect(writtenText(grams, "Small", 180, "ar")).toBe("18.0 جم (المعتاد 14.0 جم)");
    expect(writtenText(grams, "Small", 180, "en")).toBe("18.0 g (standard 14.0 g)");
  });
});
