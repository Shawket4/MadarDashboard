/**
 * Reports › Pay-outs, the pure half: figures per type, the change from the
 * previous period, the trend's periods, the branch and teller splits, where
 * the drawers' cash went, and the list's filters. Amounts are piastres,
 * positive (the cash that left), net of corrections, as the API sends them.
 */
import { TZDate } from "@date-fns/tz";
import type { TFunction } from "i18next";

import type { PayoutItemTotal, PayoutRow, PayoutsCashFlow, PayoutTrendPoint, PayoutTypeTotal } from "@/data/api/generated/models";
import { businessDate, fmtPeriod, getActiveTz } from "@/lib/format";
import { PAYOUT_TYPE_KEYS, payoutTypeKey } from "@/features/tills/payout-types";

export type Granularity = "day" | "week" | "month";
export const GRANULARITIES: readonly Granularity[] = ["day", "week", "month"];

const DAY_MS = 86_400_000;

/**
 * The period size a range opens on when the link names none (both dashboards
 * alike): up to 32 days Daily, up to 186 Weekly, past that Monthly. A year by
 * day would be 365 bars too thin to read.
 */
export function defaultGranularity(from: string | null | undefined, to: string | null | undefined): Granularity {
  const days = (Date.parse(to ?? "") - Date.parse(from ?? "")) / DAY_MS;
  if (!Number.isFinite(days) || days <= 32) return "day";
  return days <= 186 ? "week" : "month";
}

/** The period size on screen: the one the link names, else the range's default. */
export const granularityOf = (named: Granularity | "", from: string | null | undefined, to: string | null | undefined): Granularity =>
  named || defaultGranularity(from, to);

export interface TypeFigure {
  amount: number;
  count: number;
}

/** Totals keyed by type ("unspecified" for none). */
export function figuresByType(totals: readonly PayoutTypeTotal[]): Map<string, TypeFigure> {
  const out = new Map<string, TypeFigure>();
  for (const r of totals) {
    const key = payoutTypeKey(r.payout_type);
    const f = out.get(key) ?? { amount: 0, count: 0 };
    out.set(key, { amount: f.amount + r.amount, count: f.count + r.count });
  }
  return out;
}

/**
 * The types the period has anything for, in the report's order (the five,
 * Unspecified), then any word a newer server sends: the columns of the splits
 * and the series of the trend. A type whose pay-outs were all corrected still
 * shows (its count is 0, its amount 0) only if it has a figure at all.
 */
export function typesPresent(totals: readonly PayoutTypeTotal[]): string[] {
  const keys = new Set(totals.filter((r) => r.amount !== 0 || r.count > 0).map((r) => payoutTypeKey(r.payout_type)));
  const known = PAYOUT_TYPE_KEYS.filter((k) => keys.has(k));
  const other = [...keys].filter((k) => !(PAYOUT_TYPE_KEYS as readonly string[]).includes(k)).sort();
  return [...known, ...other];
}

/**
 * A tile for each of the six (the five types, then Unspecified), then one for
 * each word a newer server sends, in either period, so every pay-out is in
 * some tile and the export's Total row is the subtitle's.
 */
export function tileKeys(totals: readonly PayoutTypeTotal[], previous: readonly PayoutTypeTotal[]): string[] {
  const known = PAYOUT_TYPE_KEYS as readonly string[];
  const other = new Set([...totals, ...previous].map((r) => payoutTypeKey(r.payout_type)).filter((k) => !known.includes(k)));
  return [...known, ...[...other].sort()];
}

/** How a type's total compares with the previous period of equal length. */
export type Change =
  /** No previous period to compare with, or nothing in either. */
  | { kind: "none" }
  /** Nothing in the previous period, something now. */
  | { kind: "new" }
  | { kind: "same" }
  /** `ratio` is the size of the change, positive (0.12 = 12%). */
  | { kind: "up" | "down"; ratio: number };

export function changeOf(current: number, previous: number, hasPrevious: boolean): Change {
  if (!hasPrevious || (current === 0 && previous === 0)) return { kind: "none" };
  if (previous === 0) return { kind: "new" };
  if (current === previous) return { kind: "same" };
  const ratio = Math.abs(current - previous) / previous;
  return { kind: current > previous ? "up" : "down", ratio };
}

/**
 * The export's Change column: signed (0.125 = 12.5% more, -0.2 = 20% less),
 * `null` when nothing was paid out before (no percentage of nothing).
 */
export const changeRatio = (current: number, previous: number): number | null =>
  previous === 0 ? null : (current - previous) / previous;

// ── The trend ────────────────────────────────────────────────────────────────

const ymd = (d: Date): string => d.toISOString().slice(0, 10);
const utcDay = (s: string): Date => new Date(`${s}T00:00:00Z`);
const addDays = (s: string, n: number): string => {
  const d = utcDay(s);
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
};

/** The Saturday a business date's week starts on (the server's `week_start`). */
export function weekStart(day: string): string {
  const dow = utcDay(day).getUTCDay(); // 0 = Sunday … 6 = Saturday
  return addDays(day, -((dow + 1) % 7));
}

/** The period a business date falls in. */
export function periodOf(day: string, granularity: Granularity): string {
  if (granularity === "week") return weekStart(day);
  if (granularity === "month") return `${day.slice(0, 7)}-01`;
  return day;
}

/** Past this many periods the gaps are not filled (a hand-made range of years, by day). */
const MAX_FILLED = 1000;

/**
 * Every period from `from` to `to` (instants, read as business dates in `tz`),
 * so a day with no pay-out is a gap on the axis rather than a missing day
 * that squeezes the weeks around it.
 */
export function periodStarts(from: string, to: string, granularity: Granularity, tz: string = getActiveTz()): string[] {
  const first = periodOf(businessDate(from, tz), granularity);
  const last = periodOf(businessDate(to, tz), granularity);
  const out: string[] = [];
  for (let p = first; p <= last && out.length <= MAX_FILLED; ) {
    out.push(p);
    if (granularity === "month") {
      const d = utcDay(p);
      d.setUTCMonth(d.getUTCMonth() + 1);
      p = ymd(d);
    } else {
      p = addDays(p, granularity === "week" ? 7 : 1);
    }
  }
  return out.length > MAX_FILLED ? [] : out;
}

export interface TrendRow {
  period: string;
  [type: string]: number | string;
}

/** One row per period, an amount per type (0 where there was none), oldest first. */
export function trendRows(trend: readonly PayoutTrendPoint[], types: readonly string[], periods: readonly string[]): TrendRow[] {
  const rows = new Map<string, TrendRow>();
  const blank = (period: string): TrendRow => Object.fromEntries([["period", period], ...types.map((k) => [k, 0])]) as TrendRow;
  for (const p of periods) rows.set(p, blank(p));
  for (const pt of trend) {
    const row = rows.get(pt.period_start) ?? blank(pt.period_start);
    const key = payoutTypeKey(pt.payout_type);
    row[key] = ((row[key] as number | undefined) ?? 0) + pt.amount;
    rows.set(pt.period_start, row);
  }
  return [...rows.values()].sort((a, b) => (a.period < b.period ? -1 : a.period > b.period ? 1 : 0));
}

/** A period's first business date, as the axis reads it: `12 Sep`, or `Sep 2026` by month. */
export function fmtPeriodStart(day: string, granularity: Granularity): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return day;
  // A calendar day, not an instant: pinned to local noon so no zone moves it.
  const noon = new TZDate(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, getActiveTz());
  return fmtPeriod(noon.toISOString(), granularity === "month" ? "monthly" : "daily");
}

// ── By branch, by teller ─────────────────────────────────────────────────────

export interface SplitRow {
  id: string;
  name: string;
  /** Per type key. */
  amounts: Record<string, number>;
  total: number;
  count: number;
}

/** One row per branch (or teller), its types side by side, largest total first. */
export function splitRows<T extends { payout_type?: string | null; amount: number; count: number }>(
  rows: readonly T[],
  idOf: (r: T) => string,
  nameOf: (r: T) => string,
): SplitRow[] {
  const out = new Map<string, SplitRow>();
  for (const r of rows) {
    const id = idOf(r);
    const row = out.get(id) ?? { id, name: nameOf(r), amounts: {}, total: 0, count: 0 };
    const key = payoutTypeKey(r.payout_type);
    row.amounts[key] = (row.amounts[key] ?? 0) + r.amount;
    row.total += r.amount;
    row.count += r.count;
    out.set(id, row);
  }
  return [...out.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

// ── Where the drawers' cash went ─────────────────────────────────────────────

/** The types that are a cost of running the shop; the rest is money moved, not spent. */
const NOT_COSTS = new Set(["owner_withdrawal", "bank_deposit"]);

/** The cost types, each a line of its own even at 0, in the tiles' order. */
const COST_KEYS = PAYOUT_TYPE_KEYS.filter((k) => !NOT_COSTS.has(k));

export interface CashFlowLines {
  tills: number;
  cashTaken: number;
  payIns: number;
  /** Expense, stock purchase, staff payment and Unspecified (each always), then any newer word with an amount. */
  costs: { key: string; amount: number }[];
  costsTotal: number;
  ownerWithdrawals: number;
  bankDeposits: number;
  safeDrops: number;
  /** Signed. */
  adjustments: number;
  leftInDrawers: number;
}

/**
 * The cash taken at the counter, followed down to what stayed in the drawers:
 * cash taken + pay-ins − costs − owner withdrawals − bank deposits − safe
 * drops ± adjustments = left in the drawers. The pay-out lines come from the
 * same totals as the tiles, which sum to the cash flow's `pay_outs`, so the
 * lines add up to the server's `left_in_drawers`.
 */
export function cashFlowLines(flow: PayoutsCashFlow, totals: readonly PayoutTypeTotal[]): CashFlowLines {
  const by = figuresByType(totals);
  const known = PAYOUT_TYPE_KEYS as readonly string[];
  const newer = [...by.entries()]
    .filter(([key, f]) => !known.includes(key) && f.amount !== 0)
    .map(([key, f]) => ({ key, amount: f.amount }))
    .sort((a, b) => a.key.localeCompare(b.key));
  const costs = [...COST_KEYS.map((key) => ({ key: key as string, amount: by.get(key)?.amount ?? 0 })), ...newer];
  return {
    tills: flow.tills,
    cashTaken: flow.net_cash_payment,
    payIns: flow.pay_ins,
    costs,
    costsTotal: costs.reduce((s, c) => s + c.amount, 0),
    ownerWithdrawals: by.get("owner_withdrawal")?.amount ?? 0,
    bankDeposits: by.get("bank_deposit")?.amount ?? 0,
    safeDrops: flow.safe_drops,
    adjustments: flow.cash_adjustments,
    leftInDrawers: flow.left_in_drawers,
  };
}

// ── Stock purchases by item ──────────────────────────────────────────────────

export interface StockItemLine extends PayoutItemTotal {
  /** Of every stock purchase in the period (0.25 = a quarter). */
  share: number;
}

/**
 * The items the period's stock purchases named, each with its share of them.
 * An item whose purchases were all corrected (nothing left, none counted) is
 * left out: it was not bought.
 */
export function stockItemLines(items: readonly PayoutItemTotal[]): StockItemLine[] {
  const kept = items.filter((i) => i.amount !== 0 || i.count > 0);
  const all = kept.reduce((s, i) => s + i.amount, 0);
  return kept.map((i) => ({ ...i, share: all > 0 ? i.amount / all : 0 }));
}

// ── The list ─────────────────────────────────────────────────────────────────

/**
 * A pay-out's Item, on screen and in the file: the item a stock purchase
 * named, "Not named" for one that named none, nothing for the other types.
 */
export const payoutItemText = (t: TFunction, r: Pick<PayoutRow, "payout_item_name" | "payout_type">): string | null =>
  r.payout_item_name || (r.payout_type === "stock_purchase" ? t("tills.payoutItemNone", "Not named") : null);

/** The list's "item" filter value for a stock purchase that names no item. */
export const NO_ITEM = "none";

export interface RowFilter {
  /** "" = every type; "unspecified" = none recorded. */
  type: string;
  /** "" = everyone; else a teller id (who recorded it). */
  teller: string;
  /** "" = any; {@link NO_ITEM} = a stock purchase naming none; else an item id. */
  item: string;
  /** Words in the note. */
  q: string;
}

export function filterRows(rows: readonly PayoutRow[], f: RowFilter): PayoutRow[] {
  const q = f.q.trim().toLocaleLowerCase();
  return rows.filter((r) => {
    if (f.type && payoutTypeKey(r.payout_type) !== f.type) return false;
    if (f.teller && r.teller_id !== f.teller) return false;
    if (f.item === NO_ITEM && !(r.payout_type === "stock_purchase" && !r.payout_item_id)) return false;
    if (f.item && f.item !== NO_ITEM && r.payout_item_id !== f.item) return false;
    if (q && !r.note.toLocaleLowerCase().includes(q)) return false;
    return true;
  });
}

export interface Option {
  value: string;
  label: string;
}

/** Everyone who recorded a pay-out in the period, by name. */
export function tellerOptions(rows: readonly PayoutRow[]): Option[] {
  const seen = new Map<string, string>();
  for (const r of rows) if (!seen.has(r.teller_id)) seen.set(r.teller_id, r.teller_name || "—");
  return [...seen].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
}

/**
 * The items the period's stock purchases name, by name, and `noItem` first
 * when some named none.
 */
export function itemOptions(rows: readonly PayoutRow[], noItem: string): Option[] {
  const seen = new Map<string, string>();
  let unnamed = false;
  for (const r of rows) {
    if (r.payout_item_id) {
      if (!seen.has(r.payout_item_id)) seen.set(r.payout_item_id, r.payout_item_name || "—");
    } else if (r.payout_type === "stock_purchase") unnamed = true;
  }
  const named = [...seen].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  return unnamed ? [{ value: NO_ITEM, label: noItem }, ...named] : named;
}
