import { describe, expect, it } from "vitest";

import i18n from "@/i18n";
import {
  allocationsPayload, autoAllocate, bpToPercentText, daysBetween, fmtBp, lineSentences, linesWithCurrent, percentTextToBp, postMode,
  selectedCash, statementTotals, warningSentence, withEdits, type OpenLine,
} from "./lib";

const open = (id: string, ref: string, due: string, residual: number): OpenLine => ({ installment_id: id, doc_id: ref, ref, due_date: due, residual });
// Delta Mills: BL-118 15,000.00 due Dec 18, BL-124 21,560.00 due Jan 1.
const LINES = [open("i2", "BL-124", "2027-01-01", 2_156_000), open("i1", "BL-118", "2026-12-18", 1_500_000)];

describe("payment allocation preview", () => {
  it("sets a payment against the oldest due bill first", () => {
    const { rows, onAccount } = autoAllocate(LINES, 1_000_000);
    expect(rows.map((r) => [r.ref, r.amount, r.after])).toEqual([["BL-118", 1_000_000, 500_000], ["BL-124", 0, 2_156_000]]);
    expect(onAccount).toBe(0);
  });
  it("spills to the next bill, and what no bill takes stays on account", () => {
    const a = autoAllocate(LINES, 1_700_000);
    expect(a.rows.map((r) => r.amount)).toEqual([1_500_000, 200_000]);
    const b = autoAllocate(LINES, 5_000_000);
    expect(b.rows.map((r) => r.amount)).toEqual([1_500_000, 2_156_000]);
    expect(b.onAccount).toBe(1_344_000);
  });
  it("an edit overrides the automatic split and is capped at what is open", () => {
    const auto = autoAllocate(LINES, 1_000_000);
    const e = withEdits(auto, 1_000_000, { i2: 400_000, i1: 99_999_999 });
    expect(e.rows.map((r) => r.amount)).toEqual([1_500_000, 400_000]);
    expect(e.over).toBe(true);
    const ok = withEdits(auto, 1_000_000, { i1: 600_000, i2: 400_000 });
    expect(ok.over).toBe(false);
    expect(ok.onAccount).toBe(0);
    expect(allocationsPayload(ok.rows)).toEqual([{ installment_id: "i1", amount: 600_000 }, { installment_id: "i2", amount: 400_000 }]);
  });
});

describe("match sentences (BL-124)", () => {
  it("reads 2.7% above the order, tolerance 2%, difference 560.00", async () => {
    await i18n.changeLanguage("en");
    // The server sends 267 bp for 1,540.00 vs 1,500.00 (madar-payables vectors).
    const s = warningSentence({ kind: "price_off", against: "order", diff_bp: 267, tolerance_bp: 200, amount: 56_000 });
    const text = i18n.t(s.key, s.fallback, s.params);
    expect(text).toContain("Price 2.7% above the order.");
    expect(text).toContain("Your tolerance is 2%.");
    expect(text).toContain("560.00");
  });
  it("adds 'Quantity matches' when no warning is about quantity", async () => {
    await i18n.changeLanguage("en");
    const line = { ordered_qty: 14, received_qty: 14, billed_qty: 14, warnings: [] } as never;
    const [q] = lineSentences(line);
    expect(i18n.t(q.key, q.fallback, q.params)).toBe("Quantity matches. 14 ordered, 14 received, 14 billed.");
  });
  it("an approver may approve and post; others are blocked", () => {
    expect(postMode({ blocks_posting: false, can_approve: false })).toBe("post");
    expect(postMode({ blocks_posting: true, can_approve: true })).toBe("approve");
    expect(postMode({ blocks_posting: true, can_approve: false })).toBe("blocked");
  });
});

describe("statement and schedule figures", () => {
  it("the closing balance is opening + credits - debits", () => {
    const t = statementTotals({ opening_balance: 400_000, total_debit: 1_400_000, total_credit: 3_656_000, closing_balance: 2_656_000 });
    expect(t.consistent).toBe(true);
    expect(statementTotals({ opening_balance: 0, total_debit: 1, total_credit: 5, closing_balance: 9 }).consistent).toBe(false);
  });
  it("sums what the selected lines still need", () => {
    const lines = [
      { installment_id: "a", residual: 500_000, scheduled: 0 },
      { installment_id: "b", residual: 2_100_000, scheduled: 100_000 },
      { installment_id: "c", residual: 750_000, scheduled: 0 },
    ];
    expect(selectedCash(lines, new Set(["a", "b"]))).toBe(2_500_000);
    expect(selectedCash(lines, new Set())).toBe(0);
  });
  it("counts calendar days", () => {
    expect(daysBetween("2026-12-17", "2027-01-01")).toBe(15);
  });
});

describe("basis points", () => {
  it("round trips percent text and bp", () => {
    for (const bp of [0, 50, 200, 250, 270, 10000]) expect(percentTextToBp(bpToPercentText(bp))).toBe(bp);
    expect(bpToPercentText(250)).toBe("2.5");
    expect(bpToPercentText(200)).toBe("2");
    expect(percentTextToBp("2,5")).toBe(250);
    expect(percentTextToBp("101")).toBeNull();
    expect(percentTextToBp("abc")).toBeNull();
    expect(fmtBp(270)).toBe("2.7%");
  });
});

describe("linesWithCurrent (re-allocation)", () => {
  const open = [{ installment_id: "i1", doc_id: "d1", ref: "BL-118", due_date: "2026-12-18", residual: 350_000 }];
  const current = [{ installment_id: "i1", to_ref: "BL-118", amount: 1_000_000, released_on: null }];
  it("adds a posted payment's own allocation back to what is open", () => {
    expect(linesWithCurrent(open, current)[0].residual).toBe(1_350_000);
  });
  it("leaves a draft's plan out: the server never counted it", () => {
    expect(linesWithCurrent(open, current, false)[0].residual).toBe(350_000);
  });
});
