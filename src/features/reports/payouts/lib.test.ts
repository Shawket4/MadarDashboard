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
  changeRatio,
  defaultGranularity,
  figuresByType,
  filterRows,
  granularityOf,
  itemOptions,
  periodStarts,
  splitRows,
  stockItemLines,
  tellerOptions,
  tileKeys,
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

  it("gives the export's Change as a signed ratio, blank where no percentage can be had", () => {
    expect(changeRatio(10500, 7000)).toBe(0.5);
    expect(changeRatio(4000, 5000)).toBe(-0.2);
    expect(changeRatio(300, 300)).toBe(0);
    expect(changeRatio(300, 0)).toBeNull();
    expect(changeRatio(0, 0)).toBeNull();
  });
});

describe("the default period size", () => {
  // Cairo is UTC+3 in September, UTC+2 from November.
  it("is Daily up to 32 days of range, Weekly up to 186, Monthly past that", () => {
    expect(defaultGranularity("2026-09-17T21:00:00Z", "2026-09-18T20:59:59Z")).toBe("day"); // today
    expect(defaultGranularity("2026-08-31T21:00:00Z", "2026-09-30T20:59:59Z")).toBe("day"); // a month
    expect(defaultGranularity("2026-08-31T21:00:00Z", "2026-10-02T20:59:59Z")).toBe("day"); // 32 days
    expect(defaultGranularity("2026-08-31T21:00:00Z", "2026-10-03T20:59:59Z")).toBe("week"); // 33 days
    expect(defaultGranularity("2026-06-30T21:00:00Z", "2026-12-31T21:59:59Z")).toBe("week"); // 6 months
    expect(defaultGranularity("2025-12-31T22:00:00Z", "2026-12-31T21:59:59Z")).toBe("month"); // a year
  });

  it("is Daily without a range, and a size the link names wins", () => {
    expect(defaultGranularity(undefined, undefined)).toBe("day");
    expect(defaultGranularity("not a date", "2026-09-18T20:59:59Z")).toBe("day");
    expect(granularityOf("", "2025-12-31T22:00:00Z", "2026-12-31T21:59:59Z")).toBe("month");
    expect(granularityOf("day", "2025-12-31T22:00:00Z", "2026-12-31T21:59:59Z")).toBe("day");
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

  it("fills the gaps of up to 1,000 periods, and past that leaves only the periods with pay-outs", () => {
    // 1,000 days from 2024-01-01 is 2026-09-26; one more is 1,001.
    const filled = periodStarts("2024-01-01T10:00:00Z", "2026-09-26T10:00:00Z", "day", "UTC");
    expect(filled).toHaveLength(1000);
    expect([filled[0], filled.at(-1)]).toEqual(["2024-01-01", "2026-09-26"]);
    expect(periodStarts("2024-01-01T10:00:00Z", "2026-09-27T10:00:00Z", "day", "UTC")).toEqual([]);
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
  it("gives a tile to each of the six, then to each word a newer server sends", () => {
    const six = ["expense", "stock_purchase", "owner_withdrawal", "staff_payment", "bank_deposit", "unspecified"];
    expect(tileKeys(MOCK_PAYOUTS_REPORT().totals, MOCK_PAYOUTS_REPORT().previous_totals)).toEqual(six);
    expect(
      tileKeys(
        [{ payout_type: "tips_out", amount: 700, count: 1 }, { payout_type: "expense", amount: 100, count: 1 }],
        [{ payout_type: "rent", amount: 900, count: 1 }],
      ),
    ).toEqual([...six, "rent", "tips_out"]);
  });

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
    // Every cost type has its line, in the tiles' order, a zero one included.
    expect(l.costs).toEqual([
      { key: "expense", amount: 4000 },
      { key: "stock_purchase", amount: 10500 },
      { key: "staff_payment", amount: 0 },
      { key: "unspecified", amount: 5000 },
    ]);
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
    expect(l.costs.filter((c) => c.amount !== 0)).toEqual([{ key: "staff_payment", amount: 10_000 }]);
    expect(l.costs.map((c) => c.key)).not.toContain("owner_withdrawal");
    expect([l.ownerWithdrawals, l.bankDeposits]).toEqual([30_000, 20_000]);
    expect(l.cashTaken - l.costsTotal - l.ownerWithdrawals - l.bankDeposits).toBe(l.leftInDrawers);
  });
});

describe("stock purchases by item", () => {
  it("gives each item its share of all stock purchases, and leaves out an item whose purchases were all corrected", () => {
    const lines = stockItemLines([
      { item_id: "ing_milk", item_name: "Full-cream milk", amount: 7500, count: 3 },
      { item_id: null, item_name: null, amount: 2500, count: 1 },
      { item_id: "ing_sugar", item_name: "Sugar", amount: 0, count: 0 },
    ]);
    expect(lines.map((l) => [l.item_id, l.share])).toEqual([["ing_milk", 0.75], [null, 0.25]]);
    expect(stockItemLines([])).toEqual([]);
  });

  it("an unknown word from a newer server is a cost line of its own", () => {
    const l = cashFlowLines(
      { tills: 1, net_cash_payment: 10_000, pay_ins: 0, pay_outs: 700, safe_drops: 0, cash_adjustments: 0, left_in_drawers: 9_300 },
      [{ payout_type: "tips_out", amount: 700, count: 1 }],
    );
    expect(l.costs.map((c) => c.key)).toEqual(["expense", "stock_purchase", "staff_payment", "unspecified", "tips_out"]);
    expect(l.costsTotal).toBe(700);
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
