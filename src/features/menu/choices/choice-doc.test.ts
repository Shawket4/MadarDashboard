import { describe, expect, it } from "vitest";

import {
  changedSteps,
  copyOf,
  costOfUnits,
  emptyDoc,
  itemNameOfProblem,
  newOption,
  pickOf,
  piastresToText,
  presetOf,
  problemsByStep,
  stepsOf,
  switchKind,
  textToPiastres,
  tickState,
  toggleDrinks,
  withReplaceRule,
  withStaffDefault,
  type ChoiceDoc,
} from "./choice-doc";

describe("pick presets", () => {
  it("reads the four presets from min/max", () => {
    expect(presetOf({ min: 1, max: 1 })).toBe("exactly_one");
    expect(presetOf({ min: 0, max: 1 })).toBe("one_at_most");
    expect(presetOf({ min: 0, max: null })).toBe("any");
    expect(presetOf({ min: 0 })).toBe("any");
    expect(presetOf({ min: 1, max: 3 })).toBe("between");
    expect(presetOf({ min: 2, max: null })).toBe("between");
  });

  it("writes the presets as min/max", () => {
    expect(pickOf("exactly_one")).toEqual({ min: 1, max: 1 });
    expect(pickOf("one_at_most")).toEqual({ min: 0, max: 1 });
    expect(pickOf("any")).toEqual({ min: 0, max: null });
  });

  it("Between keeps typed numbers and never starts as 1 and 1", () => {
    expect(pickOf("between", { min: 2, max: 5 })).toEqual({ min: 2, max: 5 });
    const b = pickOf("between", { min: 1, max: 1 });
    expect(presetOf(b)).toBe("between");
    expect(b.min).toBeLessThanOrEqual(b.max as number);
  });

  it("a replace rule turns Any number into One at most (as the server's swap trigger) and leaves One at most alone", () => {
    const any = { ...emptyDoc("list"), pick: { min: 0, max: null } };
    expect(withReplaceRule(any).pick).toEqual({ min: 0, max: 1 });
    const atMost = { ...emptyDoc("list"), pick: { min: 0, max: 1 } };
    expect(withReplaceRule(atMost)).toBe(atMost);
  });
});

describe("money text", () => {
  it("shows piastres as EGP and reads them back", () => {
    expect(piastresToText(1500)).toBe("15.00");
    expect(textToPiastres("15")).toBe(1500);
    expect(textToPiastres("15,5")).toBe(1550);
    expect(textToPiastres("19.99")).toBe(1999);
    expect(textToPiastres("")).toBeNull();
    expect(textToPiastres("-1")).toBeNull();
    expect(textToPiastres("abc")).toBeNull();
  });

  it("units cost rounds half up to a piastre", () => {
    expect(costOfUnits(18, 10)).toBe(180);
    expect(costOfUnits(0.5, 3)).toBe(2);
  });
});

describe("empty documents and the kind switch", () => {
  it("a list starts with one empty row and Exactly one; an amount carries a rule and no options", () => {
    const list = emptyDoc("list", "item-1");
    expect(list.options).toHaveLength(1);
    expect(list.pick).toEqual({ min: 1, max: 1 });
    expect(list.amount).toBeUndefined();
    expect(list.owner_item_id).toBe("item-1");
    const amount = emptyDoc("amount");
    expect(amount.options).toEqual([]);
    expect(amount.pick).toBeUndefined();
    expect(amount.amount?.if_untouched).toBe("sell_start");
  });

  it("new option ids are v4 uuids and differ", () => {
    const a = newOption().id;
    const b = newOption().id;
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a).not.toBe(b);
  });

  it("switching kind clears the other kind's fields and keeps the names", () => {
    const list: ChoiceDoc = { ...emptyDoc("list"), name: "Milk", name_ar: "اللبن", prices: [{ option_id: "x", price: 5 }] };
    const amount = switchKind(list, "amount");
    expect(amount.kind).toBe("amount");
    expect(amount.name).toBe("Milk");
    expect(amount.name_ar).toBe("اللبن");
    expect(amount.options).toEqual([]);
    expect(amount.pick).toBeUndefined();
    expect(amount.prices).toEqual([]);
    expect(amount.amount).toBeDefined();
    expect(switchKind(amount, "list").amount).toBeUndefined();
  });
});

describe("steps of a document", () => {
  it("a list has options, an amount has amount, and stock can be skipped", () => {
    expect(stepsOf(emptyDoc("list"))).toEqual(["kind", "options", "prices", "stock", "used_on", "review"]);
    expect(stepsOf(emptyDoc("amount"))).toEqual(["kind", "amount", "prices", "stock", "used_on", "review"]);
    expect(stepsOf(emptyDoc("list"), false)).not.toContain("stock");
  });
});

describe("staff default", () => {
  it("exactly one option carries it", () => {
    const d = { ...emptyDoc("list"), options: [newOption("A"), newOption("B")] };
    const one = withStaffDefault(d, d.options[1].id);
    expect(one.options.map((o) => o.staff_default)).toEqual([false, true]);
    expect(withStaffDefault(one, null).options.some((o) => o.staff_default)).toBe(false);
  });
});

describe("problems", () => {
  it("groups by step and names the drink behind a used_on field", () => {
    const grouped = problemsByStep([
      { step: "kind", field: "name", code: "name_required", blocking: true },
      { step: "used_on", field: "used_on[1].sizes[0].max", code: "size_max_below_start", blocking: true },
    ]);
    expect(grouped.kind).toHaveLength(1);
    expect(grouped.used_on).toHaveLength(1);
    expect(grouped.prices).toHaveLength(0);
    const doc: ChoiceDoc = {
      ...emptyDoc("amount"),
      used_on: [
        { item_id: "a", sort: 0, offers_all: true, offered_option_ids: [], sizes: [], item_name: "Latte" },
        { item_id: "b", sort: 1, offers_all: true, offered_option_ids: [], sizes: [], item_name: "Mocha", item_name_ar: "موكا" },
      ],
    };
    expect(itemNameOfProblem(doc, "used_on[1].sizes[0].max", "en")).toBe("Mocha");
    expect(itemNameOfProblem(doc, "used_on[1].sizes[0].max", "ar")).toBe("موكا");
    expect(itemNameOfProblem(doc, "name", "en")).toBe("");
  });
});

describe("what changed", () => {
  const saved: ChoiceDoc = { ...emptyDoc("list"), name: "Milk", options: [{ ...newOption("Oat"), price: 1500 }] };

  it("nothing changed marks no step", () => {
    expect(changedSteps(saved, structuredClone(saved))).toEqual([]);
  });

  it("a renamed option marks the options step; a new price marks prices only", () => {
    const renamed = { ...saved, options: [{ ...saved.options[0], name: "Oat milk" }] };
    expect(changedSteps(saved, renamed)).toEqual(["options"]);
    const dearer = { ...saved, options: [{ ...saved.options[0], price: 2000 }] };
    expect(changedSteps(saved, dearer)).toEqual(["prices"]);
  });

  it("a ticked drink marks where it is used", () => {
    const used = toggleDrinks(saved, [{ id: "i1", name: "Latte" }], true);
    expect(changedSteps(saved, used)).toEqual(["used_on"]);
  });
});

describe("copying another choice", () => {
  it("drops id, revision, usage and facts, and gives every option a new id with its prices following", () => {
    const o = { ...newOption("Oat"), price: 1500, sale_record: "addon" as const };
    const src: ChoiceDoc = {
      ...emptyDoc("list"),
      id: "g1",
      revision: "r1",
      name: "Milk",
      options: [o],
      prices: [{ option_id: o.id, channel: "outside", price: 1700 }],
      used_on: [{ item_id: "i1", sort: 0, offers_all: true, offered_option_ids: [], sizes: [] }],
      facts: { sold: true, legacy_private: false },
    };
    const c = copyOf(src);
    expect(c.id).toBeUndefined();
    expect(c.revision).toBeUndefined();
    expect(c.used_on).toEqual([]);
    expect(c.facts).toBeUndefined();
    expect(c.options[0].id).not.toBe(o.id);
    expect(c.options[0].sale_record).toBeNull();
    expect(c.prices[0].option_id).toBe(c.options[0].id);
    expect(c.name).toBe("Milk");
  });
});

describe("tick state of drinks", () => {
  it("is on, off or indeterminate", () => {
    const d = toggleDrinks(emptyDoc("list"), [{ id: "a", name: "A" }], true);
    expect(tickState(d, ["a"])).toBe(true);
    expect(tickState(d, ["a", "b"])).toBe("indeterminate");
    expect(tickState(d, ["b"])).toBe(false);
    expect(toggleDrinks(d, [{ id: "a", name: "A" }], false).used_on).toEqual([]);
  });
});

import { decimalsOf, dialValues, normalizeDoc } from "./choice-doc";

describe("amount helpers", () => {
  it("decimals follow the numbers", () => {
    expect(decimalsOf({ min: 0, max: 30, step: 0.5, start: 18 })).toBe(1);
    expect(decimalsOf({ min: 0, max: 4, step: 1, start: 0 })).toBe(0);
  });

  it("the dial steps from min to max", () => {
    expect(dialValues({ min: 0, max: 2, step: 0.5 })).toEqual([0, 0.5, 1, 1.5, 2]);
    expect(dialValues({ min: 0, max: 1, step: 0 })).toEqual([]);
  });
});

describe("normalizeDoc", () => {
  it("a replace choice becomes One at most when it was Any number (as the server's swap trigger), Exactly one when required", () => {
    const d = { ...emptyDoc("list"), pick: { min: 0, max: null }, stock: { effect: "replace" as const, category_id: "c" }, options: [{ ...newOption("A"), staff_default: true }] };
    expect(normalizeDoc(d).pick).toEqual({ min: 0, max: 1 });
    expect(normalizeDoc({ ...d, pick: { min: 1, max: 3 } }).pick).toEqual({ min: 1, max: 1 });
  });

  it("never clears a stored staff default on its own (a drink's override can make the choice required: staff-drink money)", () => {
    const d = { ...emptyDoc("list"), pick: { min: 0, max: null }, stock: { effect: "replace" as const, category_id: "c" }, options: [{ ...newOption("A"), staff_default: true }] };
    const free = normalizeDoc({ ...d, stock: { effect: "recipe" as const, category_id: "c" } });
    expect(free.stock.category_id).toBeNull();
    expect(free.options[0].staff_default).toBe(true);
  });
});

import { withoutOption } from "./choice-doc";

describe("deleting an option", () => {
  it("drops its prices and its id from every drink's allow-list, leaving an empty list empty", () => {
    const a = newOption("A");
    const b = newOption("B");
    const d: ChoiceDoc = {
      ...emptyDoc("list"),
      options: [a, b],
      prices: [{ option_id: a.id, channel: "outside", price: 5 }],
      used_on: [{ item_id: "i", sort: 0, offers_all: false, offered_option_ids: [a.id], sizes: [] }],
    };
    const out = withoutOption(d, a.id);
    expect(out.options.map((o) => o.id)).toEqual([b.id]);
    expect(out.prices).toEqual([]);
    expect(out.used_on[0].offered_option_ids).toEqual([]);
    expect(out.used_on[0].offers_all).toBe(false);
  });
});
