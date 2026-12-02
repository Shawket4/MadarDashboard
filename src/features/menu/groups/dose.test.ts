import { describe, expect, it } from "vitest";

import { DOSE_OFF, amountPlaces, bySizeBody, doseBody, doseDraftOf, doseOptionState, doseRange, fmtAmount, makeBySizeSchema, makeDoseSchema, sameRule } from "./dose";

const m = {
  required: "required",
  whole: "whole",
  oneDecimal: "oneDecimal",
  minAtLeastZero: "min",
  maxAtLeastMin: "max",
  maxTooLarge: "tooLarge",
  stepAboveZero: "step",
  defaultInRange: "default",
  unitTooLong: "unit",
  swaps: "swaps",
};
const schema = makeDoseSchema(m);
const on = { on: true, decimals: 0, min: 0, max: 20, step: 1, default: 14, unit: "g" } as const;
const issues = (v: unknown) => {
  const r = schema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => [i.path.join("."), i.message]);
};

describe("the dose rule's schema (mirrors the server's GroupAmount::validated)", () => {
  it("takes a rule that holds together", () => {
    expect(issues(on)).toEqual([]);
    expect(issues({ ...on, min: 14, max: 14, default: 14 })).toEqual([]);
  });

  it("asks nothing of a group that is not a dose", () => {
    expect(issues({ ...DOSE_OFF })).toEqual([]);
    expect(issues({ ...on, on: false, max: null, default: NaN })).toEqual([]);
  });

  it("needs every number", () => {
    expect(issues({ ...on, max: null })).toEqual([["max", "required"]]);
    expect(issues({ ...on, step: NaN })).toEqual([["step", "required"]]);
  });

  it("refuses a least below 0, a most below the least, a step of 0, a start outside the range", () => {
    expect(issues({ ...on, min: -1 })).toEqual([["min", "min"]]);
    expect(issues({ ...on, min: 21, default: 21 })).toEqual([["max", "max"]]);
    expect(issues({ ...on, step: 0 })).toEqual([["step", "step"]]);
    expect(issues({ ...on, default: 21 })).toEqual([["default", "default"]]);
    expect(issues({ ...on, min: 5, default: 4 })).toEqual([["default", "default"]]);
    expect(issues({ ...on, max: 100_001 })).toEqual([["max", "tooLarge"]]);
  });

  it("whole numbers: no decimal anywhere", () => {
    expect(issues({ ...on, default: 17.5 })).toEqual([["default", "whole"]]);
    expect(issues({ ...on, step: 0.5 })).toEqual([["step", "whole"]]);
  });

  it("one decimal: 17.5 and a step of 0.1 or 0.5, never two places", () => {
    const one = { ...on, decimals: 1 } as const;
    expect(issues({ ...one, step: 0.5, default: 17.5 })).toEqual([]);
    expect(issues({ ...one, step: 0.1, min: 0.3, max: 19.9 })).toEqual([]);
    expect(issues({ ...one, default: 17.25 })).toEqual([["default", "oneDecimal"]]);
    expect(issues({ ...one, step: 0.05 })).toEqual([["step", "oneDecimal"]]);
  });

  it("the unit word is at most 12 characters, counted as the reader counts them", () => {
    expect(issues({ ...on, unit: "x".repeat(12) })).toEqual([]);
    expect(issues({ ...on, unit: "x".repeat(13) })).toEqual([["unit", "unit"]]);
    expect(issues({ ...on, unit: "جرام" })).toEqual([]);
  });
});

describe("the dose rule on the wire", () => {
  it("is the numbers as typed, the decimals, and the unit only when there is one", () => {
    expect(doseBody({ ...on, unit: " g " })).toEqual({ min: 0, max: 20, step: 1, default: 14, decimals: 0, unit: "g" });
    expect(doseBody({ ...on, decimals: 1, step: 0.5, default: 17.5, unit: "  " })).toEqual({ min: 0, max: 20, step: 0.5, default: 17.5, decimals: 1 });
  });

  it("reads a stored rule back as the form holds it", () => {
    expect(doseDraftOf({ min: 0, max: 20, step: 0.5, default: 17.5, decimals: 1, unit: "g" })).toEqual({ on: true, decimals: 1, min: 0, max: 20, step: 0.5, default: 17.5, unit: "g" });
    expect(doseDraftOf({ max: 20, default: 14 })).toEqual({ on: true, decimals: 0, min: 0, max: 20, step: 1, default: 14, unit: "" });
    expect(doseDraftOf(null)).toEqual(DOSE_OFF);
    expect(doseDraftOf(undefined).on).toBe(false);
  });

  it("knows an unchanged rule, so Save does not write it again", () => {
    const stored = { min: 0, max: 20, step: 1, default: 14, unit: "g" };
    expect(sameRule(stored, doseBody(on))).toBe(true);
    expect(sameRule(stored, doseBody({ ...on, default: 15 }))).toBe(false);
    expect(sameRule(stored, doseBody({ ...on, unit: "" }))).toBe(false);
    expect(sameRule(stored, doseBody({ ...on, decimals: 1 }))).toBe(false);
    expect(sameRule({ max: 20, default: 14 }, doseBody({ ...on, unit: "" }))).toBe(true);
  });
});

describe("how an amount reads", () => {
  it("reads as the rule's precision says: 18 at whole numbers, 17.5 and 18.0 at one decimal", () => {
    expect(fmtAmount(18, 0)).toBe("18");
    expect(fmtAmount(18, 1)).toBe("18.0");
    expect(fmtAmount(17.5, 1)).toBe("17.5");
    expect(fmtAmount(0.1 + 0.2, 1)).toBe("0.3");
    expect(amountPlaces({})).toBe(0);
    expect(amountPlaces({ decimals: 1 })).toBe(1);
  });

  it("the range is least–most and the unit word", () => {
    expect(doseRange({ min: 0, max: 20, step: 1, default: 14, unit: "g" })).toBe("0–20 g");
    expect(doseRange({ min: 7.5, max: 22, step: 0.5, default: 18, decimals: 1 })).toBe("7.5–22.0");
    expect(doseRange({ max: 3, default: 1, unit: null })).toBe("0–3");
  });
});

describe("the option a dose sells", () => {
  it("is the one live option; none and more than one are said, never refused", () => {
    expect(doseOptionState([])).toBe("none");
    expect(doseOptionState([{ is_active: false }])).toBe("none");
    expect(doseOptionState([{ is_active: true }])).toBe("one");
    expect(doseOptionState([{ is_active: true }, { is_active: false }])).toBe("one");
    expect(doseOptionState([{ is_active: true }, { is_active: true }])).toBe("many");
  });
});

describe("the starting amount per size", () => {
  const rule = { min: 0, max: 20, step: 1, default: 14, unit: "g" };
  const sm = { required: "required", whole: "whole", oneDecimal: "oneDecimal", range: "range" };
  const bySize = makeBySizeSchema(rule, sm);
  const errs = (sizes: { label: string; amount: number | null }[]) => {
    const r = bySize.safeParse({ sizes });
    return r.success ? [] : r.error.issues.map((i) => [i.path.join("."), i.message]);
  };

  it("an empty size is fine: it starts at the group's default", () => {
    expect(errs([{ label: "Small", amount: 14 }, { label: "Large", amount: null }])).toEqual([]);
  });

  it("refuses an amount outside the rule's range, on its own field", () => {
    expect(errs([{ label: "Small", amount: 14 }, { label: "Large", amount: 21 }])).toEqual([["sizes.1.amount", "range"]]);
    expect(errs([{ label: "Small", amount: -1 }])).toEqual([["sizes.0.amount", "range"]]);
  });

  it("refuses text the field could not read, and more places than the rule has", () => {
    expect(errs([{ label: "Small", amount: NaN }])).toEqual([["sizes.0.amount", "required"]]);
    expect(errs([{ label: "Small", amount: 17.5 }])).toEqual([["sizes.0.amount", "whole"]]);
    const one = makeBySizeSchema({ ...rule, step: 0.5, decimals: 1 }, sm);
    expect(one.safeParse({ sizes: [{ label: "Small", amount: 17.5 }] }).success).toBe(true);
    expect(one.safeParse({ sizes: [{ label: "Small", amount: 17.25 }] }).success).toBe(false);
  });

  it("sends only the sizes that have a value, by label", () => {
    expect(bySizeBody([{ label: "Small", amount: 14 }, { label: "12.oz", amount: null }, { label: "Large", amount: 18.5 }])).toEqual({
      by_size: { Small: 14, Large: 18.5 },
    });
    expect(bySizeBody([{ label: "Small", amount: null }])).toEqual({ by_size: {} });
  });
});
