import { describe, expect, it } from "vitest";

import type { ProductionOrder } from "@/data/api/generated/models";
import {
  daysBetween, egpToWholePiastres, groupOrders, inputEdits, planDrafts, postingSummary, prepItemIds, previewTotals, productKind,
  roundHalfAway, scaleBomLines, shortBy,
} from "./lib";

const order = (over: Partial<ProductionOrder>): ProductionOrder => ({
  id: "o", status: "draft", due_date: null, inputs: [], ...over,
}) as unknown as ProductionOrder;

describe("scaleBomLines", () => {
  const lines = [
    { org_ingredient_id: "flour", name: "Flour", unit: "kg", quantity: 5, unit_cost: 3000 },
    { org_ingredient_id: "eggs", name: "Eggs", unit: "pcs", quantity: 60, unit_cost: 300 },
    { org_ingredient_id: "salt", name: "Salt", unit: "kg", quantity: 0.001, unit_cost: null },
  ];

  it("scales line x planned / output, rounded to whole thousandths", () => {
    const out = scaleBomLines(lines, 10, 20);
    expect(out.map((l) => l.needed)).toEqual([2.5, 30, 0.001]);
  });

  it("rounds half away from zero only at the leaf", () => {
    // 0.001 x 5 / 20 = 0.00025 -> 0.000; 0.001 x 10 / 20 = 0.0005 -> 0.001
    expect(scaleBomLines(lines.slice(2), 5, 20)[0].needed).toBe(0);
    expect(scaleBomLines(lines.slice(2), 10, 20)[0].needed).toBe(0.001);
  });

  it("gives an unknown cost a null line cost, never 0", () => {
    const out = scaleBomLines(lines, 20, 20);
    expect(out[0].line_cost).toBe(15000);
    expect(out[2].line_cost).toBeNull();
  });

  it("returns nothing for a zero quantity or output", () => {
    expect(scaleBomLines(lines, 0, 20)).toEqual([]);
    expect(scaleBomLines(lines, 10, 0)).toEqual([]);
  });
});

describe("previewTotals", () => {
  it("adds ingredients and the extra cost scaled by planned / output", () => {
    const lines = scaleBomLines([{ org_ingredient_id: "a", name: "A", unit: "kg", quantity: 5, unit_cost: 3000 }], 20, 20);
    expect(previewTotals(lines, 5000, 20, 20)).toEqual({ ingredients: 15000, extra: 5000, batch: 20000, costMissing: false });
    expect(previewTotals(lines, 5000, 10, 20).extra).toBe(2500);
  });

  it("an unknown ingredient cost makes the batch cost unknown, not partial", () => {
    const lines = scaleBomLines([
      { org_ingredient_id: "a", name: "A", unit: "kg", quantity: 5, unit_cost: 3000 },
      { org_ingredient_id: "b", name: "B", unit: "kg", quantity: 1 },
    ], 20, 20);
    const t = previewTotals(lines, 5000, 20, 20);
    expect(t.costMissing).toBe(true);
    expect(t.ingredients).toBeNull();
    expect(t.batch).toBeNull();
    expect(t.extra).toBe(5000);
  });
});

describe("shortBy and rounding", () => {
  it("is the amount over what is on hand, in whole thousandths", () => {
    expect(shortBy(2, 0.8)).toBe(1.2);
    expect(shortBy(2, 5)).toBe(0);
    expect(shortBy(2, undefined)).toBe(0);
  });
  it("rounds half away from zero", () => {
    expect(roundHalfAway(0.0005, 3)).toBe(0.001);
    expect(roundHalfAway(-0.0005, 3)).toBe(-0.001);
    expect(roundHalfAway(1.2344, 3)).toBe(1.234);
  });
});

describe("groupOrders", () => {
  const today = "2026-12-18";
  it("puts open orders due today, overdue or undated under Due today, later ones under Later, the rest under Earlier", () => {
    const rows = [
      order({ id: "a", status: "draft", due_date: "2026-12-18" }),
      order({ id: "b", status: "in_progress", due_date: "2026-12-10" }),
      order({ id: "c", status: "draft", due_date: null }),
      order({ id: "d", status: "draft", due_date: "2026-12-25" }),
      order({ id: "e", status: "done", due_date: "2026-12-17" }),
      order({ id: "f", status: "cancelled", due_date: "2026-12-18" }),
    ];
    const g = groupOrders(rows, today);
    expect(g.map((x) => x.key)).toEqual(["dueToday", "later", "earlier"]);
    expect(g[0].rows.map((o) => o.id)).toEqual(["a", "b", "c"]);
    expect(g[1].rows.map((o) => o.id)).toEqual(["d"]);
    expect(g[2].rows.map((o) => o.id)).toEqual(["e", "f"]);
  });
  it("leaves out empty groups", () => {
    expect(groupOrders([order({ status: "done" })], today).map((x) => x.key)).toEqual(["earlier"]);
    expect(groupOrders([], today)).toEqual([]);
  });
});

describe("kind: finished product or prep item", () => {
  it("a producible item that another recipe uses is a prep item, otherwise finished", () => {
    const prep = prepItemIds([
      { lines: [{ org_ingredient_id: "flour", is_producible: false }, { org_ingredient_id: "dough", is_producible: true }] },
    ] as never);
    expect(productKind({ org_ingredient_id: "dough" }, prep)).toBe("prep");
    expect(productKind({ org_ingredient_id: "cake" }, prep)).toBe("finished");
    expect(productKind({ org_ingredient_id: "flour" }, prep)).toBe("finished");
  });
});

describe("postingSummary", () => {
  const done = order({
    status: "done", reference: "PR-14", output_name: "Chocolate cake", unit: "pcs", good_qty: 18,
    consumed_cost: 115000, extra_cost: 5000, total_cost: 120000,
    inputs: [
      { name: "Flour", unit: "kg", actual_qty: 5, value: 15000 },
      { name: "Butter", unit: "kg", actual_qty: 2, value: 50000 },
      { name: "Unused", unit: "kg", actual_qty: 0, value: 0 },
      { name: "Cocoa", unit: "kg", actual_qty: 0.5, value: null },
    ] as never,
  });

  it("one negative row per used input, then the output as a positive row", () => {
    const s = postingSummary(done);
    expect(s.rows.map((r) => [r.kind, r.name, r.qty, r.value])).toEqual([
      ["used", "Flour", -5, -15000],
      ["used", "Butter", -2, -50000],
      ["used", "Cocoa", -0.5, null],
      ["made", "Chocolate cake", 18, 120000],
    ]);
  });

  it("totals: ingredients left, output in, and the extra cost between them", () => {
    const s = postingSummary(done);
    expect(s.ingredientsLeft).toBe(-115000);
    expect(s.outputIn).toBe(120000);
    expect(s.extraCost).toBe(5000);
    expect(s.outputIn! + s.ingredientsLeft!).toBe(s.extraCost);
  });

  it("an order with no cost keeps unknown as null, never 0", () => {
    const s = postingSummary(order({ status: "done", reference: "PR-1", output_name: "X", unit: "pcs", good_qty: 3, inputs: [] }));
    expect(s.ingredientsLeft).toBeNull();
    expect(s.outputIn).toBeNull();
    expect(s.rows[0].value).toBeNull();
  });
});

describe("inputEdits", () => {
  const inputs = [
    { org_ingredient_id: "flour", actual_qty: 5 },
    { org_ingredient_id: "eggs", actual_qty: 60 },
  ] as never;
  it("sends only the inputs whose typed amount differs, in whole thousandths", () => {
    expect(inputEdits(inputs, { flour: "5", eggs: "58" })).toEqual([{ org_ingredient_id: "eggs", actual_qty: 58 }]);
    expect(inputEdits(inputs, { flour: "5.0004" })).toEqual([]);
  });
  it("ignores blanks and negatives", () => {
    expect(inputEdits(inputs, { flour: "", eggs: "-1" })).toEqual([]);
  });
});

describe("plan and money helpers", () => {
  it("one draft per ticked row with something suggested", () => {
    const rows = [
      { output_item_id: "a", suggested: 20 },
      { output_item_id: "b", suggested: 0 },
      { output_item_id: "c", suggested: 12 },
    ];
    expect(planDrafts(rows, new Set(["a", "b"]))).toEqual([{ output_item_id: "a", planned_qty: 20 }]);
  });
  it("EGP text to whole piastres", () => {
    expect(egpToWholePiastres("50")).toBe(5000);
    expect(egpToWholePiastres("19.99")).toBe(1999);
    expect(egpToWholePiastres("0,5")).toBe(50);
    expect(egpToWholePiastres("1.005")).toBeNull();
    expect(egpToWholePiastres("abc")).toBeNull();
    expect(egpToWholePiastres("")).toBeNull();
  });
  it("whole days between two dates", () => {
    expect(daysBetween("2026-12-18", "2026-12-21")).toBe(3);
  });
});
