/**
 * The storefront's dose helper: ticks to what a customer reads, and where the
 * dial may stand. It mirrors madar-shared's `madar_catalog::dose` (`format`,
 * `from_ticks`, `clamp`, `default_for`, `option_of`), which the wasm package
 * does not export; the cases below are that module's own.
 */
import { describe, expect, it } from "vitest";

import { doseText, fmtTicks, holdTicks, itemDoses, startTicks, stepTicks, ticksToAmount, type DoseRule } from "./dose";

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
