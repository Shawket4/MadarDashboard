import type { GoodsReceipt, GoodsReceiptLine, OrgIngredient } from "@/data/api/generated/models";
import { unitsForFamily } from "./lib";

/** The all-zero UUID: the returns/orders lists read it as "every location I may read". */
export const NIL_UUID = "00000000-0000-0000-0000-000000000000";

/** Sentinel for "a unit that is neither in the family nor the pack" in the price dialog's unit picker. */
export const OTHER_UNIT = "__other__";

/** The units a price may be quoted in for an item: its unit family plus its named pack. */
export function purchaseUnitsFor(ing: Pick<OrgIngredient, "unit" | "pack_unit"> | undefined): string[] {
  if (!ing) return [];
  const family = unitsForFamily(ing.unit);
  return ing.pack_unit && !family.includes(ing.pack_unit) ? [...family, ing.pack_unit] : family;
}

/**
 * Whether the dialog must ask "units per purchase unit": only for a unit the
 * item does not know (not in its family, not its pack). For anything else the
 * server derives the factor.
 */
export function needsUnitsPer(ing: Pick<OrgIngredient, "unit" | "pack_unit"> | undefined, unit: string): boolean {
  if (!ing || !unit.trim()) return false;
  return !purchaseUnitsFor(ing).includes(unit.trim());
}

/** A typed non-negative whole number of days, or null when blank/invalid. */
export function parseDays(text: string): number | null {
  const s = text.trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 0 && n <= 365 ? n : null;
}

/** Quantity returnable from one receipt line (base units): received minus what earlier returns took. */
// `returned_qty` is tolerated missing: a server before Release D2 never sends it.
export function returnableQty(line: Pick<GoodsReceiptLine, "quantity"> & { returned_qty?: number | null }): number {
  const left = line.quantity - (line.returned_qty ?? 0);
  return left > 0 ? Math.round(left * 1000) / 1000 : 0;
}

/** Piastres of one receipt line's unit cost per base unit, at full precision (null when unknown). */
export function lineUnitCost(line: Pick<GoodsReceiptLine, "unit_cost_exact" | "unit_cost" | "line_cost" | "quantity">): number | null {
  if (line.unit_cost_exact != null) return line.unit_cost_exact;
  if (line.unit_cost != null) return line.unit_cost;
  if (line.line_cost != null && line.quantity) return Math.abs(line.line_cost / line.quantity);
  return null;
}

/** Whole piastres a returned quantity is worth at that delivery's cost. */
export function returnValue(line: Parameters<typeof lineUnitCost>[0], qty: number): number {
  const c = lineUnitCost(line);
  return c == null || !Number.isFinite(qty) ? 0 : Math.round(c * qty);
}

/** A return's value: the sum of |line_cost| (piastres). */
export function returnTotal(r: Pick<GoodsReceipt, "lines">): number {
  return r.lines.reduce((s, l) => s + Math.abs(l.line_cost ?? 0), 0);
}

/** The deliveries a return can come from: real receipts, not earlier returns, newest first. */
export function deliveriesOf(receipts: GoodsReceipt[] | undefined): GoodsReceipt[] {
  return (receipts ?? [])
    .filter((r) => !r.is_return)
    .slice()
    .sort((a, b) => (a.received_at < b.received_at ? 1 : -1));
}
