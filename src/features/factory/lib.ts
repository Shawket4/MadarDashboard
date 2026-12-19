import type { TFunction } from "i18next";

import type { StatusTone } from "@/components/app/status-pill";
import type {
  ProductionBom,
  ProductionOrder,
  ProductionOrderInput,
  ProductionOrderStatus,
  ProductionProduct,
} from "@/data/api/generated/models";
import { queryClient } from "@/data/api/query";
import { invalidateInventory } from "@/features/inventory/lib";
import { fmtUnit } from "@/lib/format";

/**
 * Pure helpers of the factory screens. The server is the authority for every
 * figure; the scaling here is the preview a person sees before saving, and
 * follows the same rule (line × planned ÷ batch output, rounded only at the
 * leaf, to whole thousandths, half away from zero).
 */

/** Half away from zero, to `places` decimals, without float drift at the edge. */
export function roundHalfAway(n: number, places: number): number {
  const f = 10 ** places;
  const x = Math.abs(n) * f;
  const r = Math.floor(x + 0.5 + 1e-9);
  return (n < 0 ? -r : r) / f;
}

export const unitLabel = (t: TFunction, unit: string): string => t(`units.${unit}`, fmtUnit(unit));

/** Parse a typed quantity: a positive number, or null. */
export function parseQty(s: string): number | null {
  const n = parseFloat(s.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// ── The new-order preview ────────────────────────────────────────────────────

export interface PreviewLine {
  org_ingredient_id: string;
  name: string;
  unit: string;
  /** Scaled quantity for the planned amount, whole thousandths. */
  needed: number;
  /** Cost at the factory, piastres per base unit; null = unknown (never 0). */
  unit_cost: number | null;
  /** Piastres for this line, whole; null when the cost is unknown. */
  line_cost: number | null;
}

export interface PreviewBomLine {
  org_ingredient_id: string;
  name: string;
  unit: string;
  quantity: number;
  unit_cost?: number | null;
}

/** The BOM's lines scaled to `planned` units: line × planned ÷ output. */
export function scaleBomLines(lines: PreviewBomLine[], planned: number, outputQty: number): PreviewLine[] {
  if (!(outputQty > 0) || !(planned > 0)) return [];
  return lines.map((l) => {
    const needed = roundHalfAway((l.quantity * planned) / outputQty, 3);
    const unit_cost = l.unit_cost ?? null;
    return {
      org_ingredient_id: l.org_ingredient_id,
      name: l.name,
      unit: l.unit,
      needed,
      unit_cost,
      line_cost: unit_cost == null ? null : Math.round(needed * unit_cost),
    };
  });
}

export interface PreviewTotals {
  /** Null when any ingredient has no cost. */
  ingredients: number | null;
  extra: number;
  /** Null when any ingredient has no cost. */
  batch: number | null;
  costMissing: boolean;
}

/** Ingredients, extra cost (per batch × planned ÷ output) and the planned batch cost. */
export function previewTotals(lines: PreviewLine[], extraCostPerBatch: number, planned: number, outputQty: number): PreviewTotals {
  const costMissing = lines.some((l) => l.line_cost == null);
  const ingredients = costMissing ? null : lines.reduce((s, l) => s + (l.line_cost ?? 0), 0);
  const extra = outputQty > 0 && planned > 0 ? Math.round((extraCostPerBatch * planned) / outputQty) : 0;
  return { ingredients, extra, batch: ingredients == null ? null : ingredients + extra, costMissing };
}

/** The short amount of an input against on-hand (0 when covered). Whole thousandths. */
export function shortBy(needed: number, onHand: number | null | undefined): number {
  if (onHand == null) return 0;
  return Math.max(0, Math.round(needed * 1000) - Math.round(onHand * 1000)) / 1000;
}

// ── Orders list ──────────────────────────────────────────────────────────────

export const OPEN_STATUSES: ProductionOrderStatus[] = ["draft", "in_progress"];
export const isOpen = (o: Pick<ProductionOrder, "status">): boolean => OPEN_STATUSES.includes(o.status);

export const ORDER_TONES: Record<string, StatusTone> = {
  draft: "neutral",
  in_progress: "info",
  done: "success",
  cancelled: "neutral",
  voided: "danger",
};

export function orderStatusLabel(t: TFunction, status: string): string {
  return t(`factory.status.${status}`, status);
}

export type OrderGroupKey = "dueToday" | "later" | "earlier";

/**
 * Groups of the orders list. Due today: an open order due today, overdue or
 * undated (the server's own rule for the Today page). Later: an open order due
 * after today. Earlier: everything else (done, cancelled, voided).
 * `today` is the shop's date (`YYYY-MM-DD`), never the device's.
 */
export function groupOrders(orders: ProductionOrder[], today: string): { key: OrderGroupKey; rows: ProductionOrder[] }[] {
  const out: Record<OrderGroupKey, ProductionOrder[]> = { dueToday: [], later: [], earlier: [] };
  for (const o of orders) {
    if (!isOpen(o)) out.earlier.push(o);
    else if (!o.due_date || o.due_date <= today) out.dueToday.push(o);
    else out.later.push(o);
  }
  return (["dueToday", "later", "earlier"] as const).filter((k) => out[k].length).map((key) => ({ key, rows: out[key] }));
}

// ── Kind: finished product or prep item ──────────────────────────────────────

/** Ids of the producible items that another recipe uses as an ingredient. */
export function prepItemIds(boms: Pick<ProductionBom, "lines">[]): Set<string> {
  const ids = new Set<string>();
  for (const b of boms) for (const l of b.lines) if (l.is_producible) ids.add(l.org_ingredient_id);
  return ids;
}

export type ProductKind = "finished" | "prep";
export const productKind = (p: Pick<ProductionProduct, "org_ingredient_id">, prep: Set<string>): ProductKind =>
  prep.has(p.org_ingredient_id) ? "prep" : "finished";

// ── What posting a done order did ────────────────────────────────────────────

export interface PostingRow {
  kind: "used" | "made";
  name: string;
  unit: string;
  /** Signed: negative for what left the stock. */
  qty: number;
  /** Signed piastres; null when the cost is unknown. */
  value: number | null;
}

export interface PostingSummary {
  rows: PostingRow[];
  /** Negative: the ingredients that left the stock. Null when a cost is unknown. */
  ingredientsLeft: number | null;
  /** The output's value as posted. Null when the order has no cost. */
  outputIn: number | null;
  extraCost: number | null;
}

/** One row per input (used) plus the output (made), with the totals under them. */
export function postingSummary(o: ProductionOrder): PostingSummary {
  const used: PostingRow[] = o.inputs
    .filter((i) => i.actual_qty > 0)
    .map((i) => ({ kind: "used", name: i.name, unit: i.unit, qty: -i.actual_qty, value: i.value == null ? null : -i.value }));
  const made: PostingRow = { kind: "made", name: o.output_name, unit: o.unit, qty: o.good_qty ?? 0, value: o.total_cost ?? null };
  const ingredientsLeft = o.consumed_cost == null ? null : -o.consumed_cost;
  return { rows: [...used, made], ingredientsLeft, outputIn: o.total_cost ?? null, extraCost: o.extra_cost ?? null };
}

// ── Bodies ───────────────────────────────────────────────────────────────────

/** The inputs a person changed, as PATCH/complete `inputs` (never the untouched ones). */
export function inputEdits(inputs: ProductionOrderInput[], typed: Record<string, string>): { org_ingredient_id: string; actual_qty: number }[] {
  const edits: { org_ingredient_id: string; actual_qty: number }[] = [];
  for (const i of inputs) {
    const raw = typed[i.org_ingredient_id];
    if (raw === undefined) continue;
    const n = parseFloat(raw.replace(",", "."));
    if (!Number.isFinite(n) || n < 0) continue;
    if (Math.round(n * 1000) !== Math.round(i.actual_qty * 1000)) edits.push({ org_ingredient_id: i.org_ingredient_id, actual_qty: n });
  }
  return edits;
}

/** Whole days between two `YYYY-MM-DD` dates (b − a). */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

/** One draft order per ticked plan row: planned = the suggested quantity. */
export function planDrafts(rows: { output_item_id: string; suggested: number }[], ticked: Set<string>) {
  return rows
    .filter((r) => ticked.has(r.output_item_id) && r.suggested > 0)
    .map((r) => ({ output_item_id: r.output_item_id, planned_qty: r.suggested }));
}

/** EGP text (what a person types) to whole piastres, or null for anything else. */
export function egpToWholePiastres(text: string): number | null {
  const s = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(s) && !/^\.\d{1,2}$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

/** Refresh everything the factory shows, and the inventory beside it (stock moves). */
export const invalidateFactory = async () => {
  await queryClient.invalidateQueries({
    predicate: (q) => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith("/production"),
  });
  await invalidateInventory();
};
