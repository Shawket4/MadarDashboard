import { describe, expect, it } from "vitest";

import type { StopDraft } from "./dose-stops";
import { AxiosError, type AxiosResponse } from "axios";

import { DOSE_OFF, amountPlaces, bySizeBody, doseBody, doseDraftOf, doseOptionState, doseRange, fmtAmount, knowsNamedStops, makeBySizeSchema, makeDoseSchema, sameRule } from "./dose";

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
const on = { on: true, decimals: 0, min: 0, max: 20, step: 1, default: 14, unit: "g", unit_ar: "", optional: false, stops: [] as StopDraft[] } as const;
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

  it("the Arabic unit word too: at most 12 characters, and blank is none", () => {
    expect(issues({ ...on, unit_ar: "معلقة" })).toEqual([]);
    expect(issues({ ...on, unit_ar: "م".repeat(12) })).toEqual([]);
    expect(issues({ ...on, unit_ar: "م".repeat(13) })).toEqual([["unit_ar", "unit"]]);
    expect(issues({ ...on, unit_ar: `  ${"م".repeat(12)}  ` })).toEqual([]);
  });
});

describe("the dose rule on the wire", () => {
  it("is the numbers as typed, the decimals, and the unit only when there is one", () => {
    expect(doseBody({ ...on, unit: " g " })).toEqual({ min: 0, max: 20, step: 1, default: 14, decimals: 0, unit: "g", unit_ar: "", optional: false, stops: [] });
    expect(doseBody({ ...on, decimals: 1, step: 0.5, default: 17.5, unit: "  " })).toEqual({ min: 0, max: 20, step: 0.5, default: 17.5, decimals: 1, unit_ar: "", optional: false, stops: [] });
  });

  it("always says the Arabic unit, trimmed: \"\" when empty, so a cleared word is cleared (left out, the server keeps it)", () => {
    expect(doseBody({ ...on, unit: "tsp", unit_ar: " معلقة " })).toMatchObject({ unit: "tsp", unit_ar: "معلقة" });
    expect(doseBody({ ...on, unit_ar: "" })).toHaveProperty("unit_ar", "");
    expect(doseBody({ ...on, unit_ar: "   " })).toHaveProperty("unit_ar", "");
  });

  it("always says optional and the stops: this editor holds them ([] clears the organisation's)", () => {
    const sugar = {
      ...on,
      decimals: 1 as const,
      max: 4,
      step: 0.5,
      default: 0,
      unit: "tsp",
      unit_ar: "معلقة",
      optional: true,
      stops: [
        { label: " Mazboot ", label_ar: "مظبوط", amount: 1 },
        { label: "Sada", label_ar: "  ", amount: 0 },
      ],
    };
    expect(doseBody(sugar)).toEqual({
      min: 0,
      max: 4,
      step: 0.5,
      default: 0,
      decimals: 1,
      unit: "tsp",
      unit_ar: "معلقة",
      optional: true,
      // Least first, names trimmed, a blank Arabic name left out: as the server stores them.
      stops: [
        { label: "Sada", amount: 0 },
        { label: "Mazboot", label_ar: "مظبوط", amount: 1 },
      ],
    });
  });

  it("checks the stops against the rule being saved", () => {
    const sugar = { ...on, decimals: 1 as const, max: 4, step: 0.5, default: 0 };
    expect(issues({ ...sugar, stops: [{ label: "Mazboot", label_ar: "", amount: 1 }] })).toEqual([]);
    expect(issues({ ...sugar, stops: [{ label: "Too much", label_ar: "", amount: 4.5 }] })).toEqual([["stops.0.amount", "Must be between 0.0 and 4.0."]]);
    expect(issues({ ...sugar, stops: [{ label: "", label_ar: "", amount: 0.7 }] })).toEqual([
      ["stops.0.label", "Each stop needs a name."],
      ["stops.0.amount", "Must be on the dial's step of 0.5."],
    ]);
    // A rule that does not hold yet says so first; its stops wait.
    expect(issues({ ...sugar, max: null, stops: [{ label: "", label_ar: "", amount: 9 }] })).toEqual([["max", "required"]]);
    // A form from before the stops and the Arabic unit (no `optional`, `stops` or `unit_ar`) still reads.
    const { optional: _o, stops: _s, unit_ar: _u, ...old } = on;
    expect(issues(old)).toEqual([]);
  });

  it("reads a stored rule back as the form holds it", () => {
    expect(doseDraftOf({ min: 0, max: 20, step: 0.5, default: 17.5, decimals: 1, unit: "g" })).toEqual({ on: true, decimals: 1, min: 0, max: 20, step: 0.5, default: 17.5, unit: "g", unit_ar: "", optional: false, stops: [] });
    expect(doseDraftOf({ max: 20, default: 14 })).toEqual({ on: true, decimals: 0, min: 0, max: 20, step: 1, default: 14, unit: "", unit_ar: "", optional: false, stops: [] });
    expect(doseDraftOf({ max: 4, step: 0.5, default: 0, decimals: 1, unit: "tsp", unit_ar: "معلقة" })).toMatchObject({ unit: "tsp", unit_ar: "معلقة" });
    expect(doseDraftOf({ max: 4, step: 0.5, default: 0, decimals: 1, optional: true, stops: [{ label: "Sada", amount: 0 }] })).toMatchObject({
      optional: true,
      stops: [{ label: "Sada", label_ar: "", amount: 0 }],
    });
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
    // A server from before named stops sends neither optional nor stops: the same as off and none.
    expect(sameRule(stored, doseBody({ ...on, optional: true }))).toBe(false);
    expect(sameRule(stored, doseBody({ ...on, stops: [{ label: "Half", label_ar: "", amount: 10 }] }))).toBe(false);
    const named = { ...stored, optional: true, stops: [{ label: "Half", label_ar: "نص", amount: 10 }] };
    expect(sameRule(named, doseBody({ ...on, optional: true, stops: [{ label: " Half ", label_ar: "نص", amount: 10 }] }))).toBe(true);
    expect(sameRule(named, doseBody({ ...on, optional: true, stops: [{ label: "Half", label_ar: "", amount: 10 }] }))).toBe(false);
    // The Arabic unit: a server that answers none is the same as an empty word; a new or cleared word is a change.
    expect(sameRule(stored, doseBody({ ...on, unit_ar: "جم" }))).toBe(false);
    expect(sameRule({ ...stored, unit_ar: "جم" }, doseBody({ ...on, unit_ar: " جم " }))).toBe(true);
    expect(sameRule({ ...stored, unit_ar: "جم" }, doseBody(on))).toBe(false);
  });
});

describe("a server from before named stops (the dashboard released first)", () => {
  const refusal = (status: number) => new AxiosError(String(status), "ERR_BAD_REQUEST", undefined, undefined, { status, data: {} } as AxiosResponse);

  it("is sent the rule alone: no unit_ar, optional or stops, which it would drop and still answer 200", () => {
    const full = { ...on, unit: "tsp", unit_ar: "معلقة", optional: true, stops: [{ label: "Sada", label_ar: "", amount: 0 }] };
    expect(doseBody(full, false)).toEqual({ min: 0, max: 20, step: 1, default: 14, decimals: 0, unit: "tsp" });
    // Its stored rule reads back the same: an unchanged rule is not written again.
    expect(sameRule({ min: 0, max: 20, step: 1, default: 14, decimals: 0, unit: "tsp" }, doseBody(doseDraftOf({ max: 20, default: 14, unit: "tsp" }), false))).toBe(true);
  });

  it("is known by a stored rule with no stops; a group not a dose yet asks GET /dose-presets", () => {
    const pending = { status: "pending" as const };
    expect(knowsNamedStops({ max: 20, default: 14, stops: [] }, pending)).toBe(true);
    expect(knowsNamedStops({ max: 20, default: 14 }, { status: "success" })).toBe(false);
    expect(knowsNamedStops(null, { status: "success" })).toBe(true);
    expect(knowsNamedStops(undefined, { status: "error", error: refusal(404) })).toBe(false);
    // Any other refusal comes from a server that has the route.
    expect(knowsNamedStops(null, { status: "error", error: refusal(500) })).toBe(true);
    // Not answered yet: nothing is offered that an older server would drop.
    expect(knowsNamedStops(null, pending)).toBe(false);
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
  const sm = { required: "required", whole: "whole", oneDecimal: "oneDecimal", range: "range", startAboveMost: "startAboveMost" };
  const bySize = makeBySizeSchema(rule, sm);
  const errs = (sizes: { label: string; amount: number | null; most?: number | null }[]) => {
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
      max_by_size: {},
    });
    expect(bySizeBody([{ label: "Small", amount: null }])).toEqual({ by_size: {}, max_by_size: {} });
  });

  it("a size may have a most of its own, with or without a start of its own", () => {
    expect(errs([{ label: "Single", amount: 14, most: 15 }, { label: "Double", amount: null, most: 20 }])).toEqual([]);
    // Starting exactly at the most is fine; an empty most is the group's max.
    expect(errs([{ label: "Single", amount: 15, most: 15 }, { label: "Double", amount: 20, most: null }])).toEqual([]);
  });

  it("refuses a most outside the rule's range or with more places than the rule, on its own field", () => {
    expect(errs([{ label: "Single", amount: null, most: 21 }])).toEqual([["sizes.0.most", "range"]]);
    expect(errs([{ label: "Single", amount: null, most: -1 }])).toEqual([["sizes.0.most", "range"]]);
    expect(errs([{ label: "Single", amount: null, most: NaN }])).toEqual([["sizes.0.most", "required"]]);
    expect(errs([{ label: "Single", amount: 14, most: 15.5 }])).toEqual([["sizes.0.most", "whole"]]);
    const one = makeBySizeSchema({ ...rule, step: 0.5, decimals: 1 }, sm);
    expect(one.safeParse({ sizes: [{ label: "Single", amount: 14, most: 15.5 }] }).success).toBe(true);
    expect(one.safeParse({ sizes: [{ label: "Single", amount: 14, most: 15.25 }] }).success).toBe(false);
  });

  it("refuses a size that starts above its most: on its start, or on the most when it starts at the default", () => {
    expect(errs([{ label: "Single", amount: 16, most: 15 }])).toEqual([["sizes.0.amount", "startAboveMost"]]);
    // No start of its own: it starts at the group's 14, above a most of 10.
    expect(errs([{ label: "Single", amount: null, most: 10 }])).toEqual([["sizes.0.most", "startAboveMost"]]);
    // A number already refused is not refused twice.
    expect(errs([{ label: "Single", amount: 21, most: 15 }])).toEqual([["sizes.0.amount", "range"]]);
  });

  it("always sends the ceilings, holding only the sizes that have one", () => {
    expect(bySizeBody([{ label: "Single", amount: 14, most: 15 }, { label: "Double", amount: null, most: 20 }, { label: "Triple", amount: 18, most: null }])).toEqual({
      by_size: { Single: 14, Triple: 18 },
      max_by_size: { Single: 15, Double: 20 },
    });
  });
});
