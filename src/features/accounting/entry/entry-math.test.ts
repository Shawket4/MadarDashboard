import { describe, expect, it } from "vitest";

import { blankRow, dayBefore, fillBalancingLine, toLineInputs, totals, withCredit, withDebit, type EntryRow } from "./entry-math";

const row = (key: number, patch: Partial<EntryRow> = {}): EntryRow => ({ ...blankRow(key), ...patch });

describe("one side per line", () => {
  it("typing a debit clears the credit, and the other way round", () => {
    const r = row(1, { account_id: "a", credit: 500 });
    expect(withDebit(r, 700)).toMatchObject({ debit: 700, credit: null });
    const d = row(2, { account_id: "a", debit: 500 });
    expect(withCredit(d, 300)).toMatchObject({ credit: 300, debit: null });
  });

  it("clearing a side leaves the other one alone", () => {
    expect(withDebit(row(1, { debit: 100, credit: null }), null)).toMatchObject({ debit: null, credit: null });
    expect(withDebit(row(1, { credit: 100 }), null)).toMatchObject({ debit: null, credit: 100 });
  });
});

describe("balance check", () => {
  it("is balanced only with equal sides and two usable lines", () => {
    const ok = [row(1, { account_id: "a", debit: 1000 }), row(2, { account_id: "b", credit: 1000 })];
    expect(totals(ok)).toMatchObject({ debit: 1000, credit: 1000, diff: 0, balanced: true });
    const off = [row(1, { account_id: "a", debit: 1000 }), row(2, { account_id: "b", credit: 900 })];
    expect(totals(off)).toMatchObject({ diff: 100, balanced: false });
    expect(totals([row(1), row(2)]).balanced).toBe(false);
  });

  it("drops untouched lines and sends one side", () => {
    const lines = toLineInputs([row(1, { account_id: "a", debit: 250, label: " rent " }), row(2, { account_id: "b", credit: 250 }), row(3)]);
    expect(lines).toEqual([
      { account_id: "a", debit: 250, branch_id: null, supplier_id: null, label: "rent" },
      { account_id: "b", credit: 250, branch_id: null, supplier_id: null, label: null },
    ]);
  });
});

describe("opening balance helpers", () => {
  it("fills the closing line on the equity account with the opposite side", () => {
    let n = 10;
    const out = fillBalancingLine([row(1, { account_id: "cash", debit: 5000 }), row(2)], "equity", () => ++n);
    expect(out[1]).toMatchObject({ account_id: "equity", credit: 5000, debit: null });
    // Re-filling after the other side changes rewrites the same line, never adds a second.
    const again = fillBalancingLine([{ ...out[0], debit: 7000 }, out[1]], "equity", () => ++n);
    expect(again).toHaveLength(2);
    expect(again[1]).toMatchObject({ credit: 7000 });
  });

  it("is the day before the start, across a month edge", () => {
    expect(dayBefore("2026-03-01")).toBe("2026-02-28");
    expect(dayBefore("2026-01-01")).toBe("2025-12-31");
  });
});
