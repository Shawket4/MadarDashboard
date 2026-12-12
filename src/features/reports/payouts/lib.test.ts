/**
 * Reports › Pay-outs, the pure half: the change from the previous period,
 * weeks starting on Saturday, the trend's gaps, the splits, where the cash
 * went (adding up to the server's figure) and the list's filters.
 */
import { describe, expect, it } from "vitest";

import { MOCK_PAYOUT_ROWS, MOCK_PAYOUTS_REPORT, MOCK_TILL_SESSIONS } from "@/data/api/mock/data";
import {
  NO_ITEM,
  cashFlowLines,
  changeOf,
  figuresByType,
  filterRows,
  itemOptions,
  periodStarts,
  splitRows,
  tellerOptions,
  trendRows,
  typesPresent,
  weekStart,
} from "./lib";

const ALL = { type: "", teller: "", item: "", q: "" };
const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

describe("changeOf", () => {
  it("compares with the previous period in plain terms", () => {
    expect(changeOf(10500, 7000, true)).toEqual({ kind: "up", ratio: 0.5 });
    expect(changeOf(4000, 5000, true)).toEqual({ kind: "down", ratio: 0.2 });
    expect(changeOf(0, 20000, true)).toEqual({ kind: "down", ratio: 1 });
    expect(changeOf(300, 300, true)).toEqual({ kind: "same" });
    expect(changeOf(300, 0, true)).toEqual({ kind: "new" });
  });

  it("says nothing without a previous period, or with nothing in either", () => {
    expect(changeOf(300, 100, false)).toEqual({ kind: "none" });
    expect(changeOf(0, 0, true)).toEqual({ kind: "none" });
  });
});

describe("the trend", () => {
  it("starts a week on Saturday, as the server does", () => {
    expect(weekStart("2026-09-18")).toBe("2026-09-12"); // a Friday
    expect(weekStart("2026-09-12")).toBe("2026-09-12"); // a Saturday
    expect(weekStart("2026-09-13")).toBe("2026-09-12"); // a Sunday
    expect(weekStart("2026-01-01")).toBe("2025-12-27"); // across a year
  });

  it("lists every period of the range, so an empty day is a gap and not a missing day", () => {
    // Cairo: the 1st to the 5th of September, local.
    const from = "2026-08-31T21:00:00Z";
    const to = "2026-09-05T20:59:59Z";
    expect(periodStarts(from, to, "day", "Africa/Cairo")).toEqual(["2026-09-01", "2026-09-02", "2026-09-03", "2026-09-04", "2026-09-05"]);
    expect(periodStarts(from, to, "week", "Africa/Cairo")).toEqual(["2026-08-29", "2026-09-05"]);
    expect(periodStarts("2026-08-31T21:00:00Z", "2026-11-30T21:59:59Z", "month", "Africa/Cairo")).toEqual(["2026-09-01", "2026-10-01", "2026-11-01"]);
  });

  it("puts each type's amount in its period, 0 where there was none", () => {
    const report = MOCK_PAYOUTS_REPORT("day");
    const types = typesPresent(report.totals);
    const rows = trendRows(report.trend, types, ["2026-09-17", "2026-09-18", "2026-09-19"]);
    expect(rows.map((r) => r.period)).toEqual(["2026-09-17", "2026-09-18", "2026-09-19"]);
    expect(rows[0]).toMatchObject({ expense: 0, stock_purchase: 0, unspecified: 0 });
    expect(rows[1]).toMatchObject({ expense: 4000, stock_purchase: 10500, unspecified: 5000 });
  });
});

describe("types and splits", () => {
  it("keys an untyped pay-out as Unspecified, and orders the types as the report does", () => {
    const by = figuresByType(MOCK_PAYOUTS_REPORT().totals);
    expect(by.get("unspecified")).toEqual({ amount: 5000, count: 1 });
    // The fully corrected owner withdrawal has no figure left: not a column.
    expect(typesPresent(MOCK_PAYOUTS_REPORT().totals)).toEqual(["expense", "stock_purchase", "unspecified"]);
  });

  it("splits by branch with the types side by side, largest total first", () => {
    const rows = splitRows(MOCK_PAYOUTS_REPORT().by_branch, (r) => r.branch_id, (r) => r.branch_name);
    expect(rows.map((r) => [r.name, r.total, r.count])).toEqual([["Maadi", 12000, 2], ["Zamalek", 7500, 2]]);
    expect(rows[1].amounts).toEqual({ unspecified: 5000, stock_purchase: 2500, owner_withdrawal: 0 });
  });

  it("agrees with the Tills report's Pay-outs column, branch by branch", () => {
    const tills = (b: string) => MOCK_TILL_SESSIONS.filter((s) => s.branch_id === b).reduce((n, s) => n + s.pay_outs, 0);
    for (const r of splitRows(MOCK_PAYOUTS_REPORT().by_branch, (x) => x.branch_id, (x) => x.branch_name)) {
      expect(r.total).toBe(tills(r.id));
    }
  });
});

describe("where the drawers' cash went", () => {
  it("adds up: cash taken + pay-ins − costs − withdrawals − deposits − drops ± adjustments = left in the drawers", () => {
    const report = MOCK_PAYOUTS_REPORT();
    const l = cashFlowLines(report.cash_flow, report.totals);
    expect(l.costs.map((c) => c.key)).toEqual(["expense", "stock_purchase", "unspecified"]);
    expect(l.costsTotal).toBe(19500);
    expect(l.cashTaken + l.payIns - l.costsTotal - l.ownerWithdrawals - l.bankDeposits - l.safeDrops + l.adjustments).toBe(l.leftInDrawers);
  });

  it("keeps owner withdrawals and bank deposits out of costs", () => {
    const l = cashFlowLines(
      { tills: 1, net_cash_payment: 100_000, pay_ins: 0, pay_outs: 60_000, safe_drops: 0, cash_adjustments: 0, left_in_drawers: 40_000 },
      [
        { payout_type: "owner_withdrawal", amount: 30_000, count: 1 },
        { payout_type: "bank_deposit", amount: 20_000, count: 1 },
        { payout_type: "staff_payment", amount: 10_000, count: 1 },
      ],
    );
    expect(l.costs).toEqual([{ key: "staff_payment", amount: 10_000 }]);
    expect([l.ownerWithdrawals, l.bankDeposits]).toEqual([30_000, 20_000]);
    expect(l.cashTaken - l.costsTotal - l.ownerWithdrawals - l.bankDeposits).toBe(l.leftInDrawers);
  });
});

describe("the list's filters", () => {
  it("filters by type, Unspecified included", () => {
    expect(ids(filterRows(MOCK_PAYOUT_ROWS, { ...ALL, type: "unspecified" }))).toEqual(["po_5"]);
    expect(ids(filterRows(MOCK_PAYOUT_ROWS, { ...ALL, type: "stock_purchase" }))).toEqual(["po_1", "po_4"]);
  });

  it("filters by who recorded it, by item (or none named), and by words in the note", () => {
    expect(ids(filterRows(MOCK_PAYOUT_ROWS, { ...ALL, teller: "user_omar" }))).toEqual(["po_1", "po_2"]);
    expect(ids(filterRows(MOCK_PAYOUT_ROWS, { ...ALL, item: "ing_milk" }))).toEqual(["po_1"]);
    expect(ids(filterRows(MOCK_PAYOUT_ROWS, { ...ALL, item: NO_ITEM }))).toEqual(["po_4"]);
    expect(ids(filterRows(MOCK_PAYOUT_ROWS, { ...ALL, q: "  SUPPLIER " }))).toEqual(["po_5"]);
  });

  it("offers the period's people and items, with Not named when a stock purchase named none", () => {
    expect(tellerOptions(MOCK_PAYOUT_ROWS)).toEqual([
      { value: "user_nour", label: "Nour Adel" },
      { value: "user_omar", label: "Omar Fathy" },
    ]);
    expect(itemOptions(MOCK_PAYOUT_ROWS, "Not named")).toEqual([
      { value: NO_ITEM, label: "Not named" },
      { value: "ing_milk", label: "Full-cream milk" },
    ]);
  });
});
