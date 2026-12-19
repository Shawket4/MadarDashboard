import type { StatusTone } from "@/components/app/status-pill";
import type { Capability } from "@/generated/capabilities";
import { queryClient } from "@/data/api/query";
import type { Branch, BranchStockRow, ItemCountInput, LastPrice, ReorderSuggestion, StockTransfer, Stocktake, StocktakeItem } from "@/data/api/generated/models";
import { fmtNumber } from "@/lib/format";
import { rules, type Action, type LineCheck, type ReceiveRefusal, type Side, type TransferStatus } from "@/lib/rules";

/**
 * Shared vocabulary + helpers for the inventory screens.
 *
 * Model (inventory v2): the org catalog is the only setup. Every branch sees the
 * whole catalog; a row with `has_activity = false` has simply never moved or
 * been counted there. Stock only changes through the ledger — the dashboard
 * never writes an on-hand figure, it counts, wastes, transfers or receives.
 */

/** Invalidate everything an inventory mutation can touch. */
export const invalidateInventory = () =>
  queryClient.invalidateQueries({
    predicate: (q) => {
      const k = q.queryKey[0];
      return (
        typeof k === "string" &&
        (k.startsWith("/inventory") ||
          k.startsWith("/stocktakes") ||
          k.startsWith("/purchasing") ||
          k.startsWith("/reports"))
      );
    },
  });

// ── Enums (mirror the backend) ───────────────────────────────────────────────

export const VARIANCE_REASONS = [
  "theft",
  "spoilage",
  "breakage",
  "miscount",
  "supplier_short",
  "transfer_error",
  "other",
] as const;
export const WASTE_REASONS = ["expired", "spoiled", "damaged", "overproduction", "theft", "other"] as const;
export const PO_STATUSES = ["draft", "to_approve", "ordered", "partially_received", "received", "cancelled"] as const;
/** Stock units the catalog supports. */
export const UNITS = ["g", "kg", "ml", "l", "pcs"] as const;

// ── Units, purchase costs, counts, transfers: madar-shared's Rust ────────────
// The rules below are madar-units and madar-inventory through WebAssembly
// (`@/lib/rules`), the code the backend runs; lib.test.ts runs them against
// the pinned unit_vectors.json and inventory_vectors.json.

/** The units something stocked in `unit` may be typed in (an unknown unit only in itself). */
export const unitsForFamily = (unit: string): string[] => rules.units_of(unit);

/** A line's unit cost DERIVED from its total, in piastres per purchase unit
 *  (8 dp, on the quantity rounded to 3 dp half away from zero, as the server
 *  stores it). `null` until both are known. Never the other way round: a unit
 *  cost rounded to whole piastres turned 12 000 g at 548.16 EGP into 600.00. */
export const unitCostFromTotal = (linePiastres: number, qty: number): number | null =>
  Number.isInteger(linePiastres) ? rules.unit_cost_from_total(linePiastres, qty) : null;

/** The catalog's estimate of a line's total, in whole piastres: its cost per
 *  stock unit × the stock units ordered, exact and rounded once. `null` when
 *  the catalog has no cost or the units don't convert (no figure rather than a
 *  wrong one). */
export const estimateLineTotal = (
  catalogCostPerStockUnit: number | null | undefined,
  qty: number,
  purchaseUnit: string,
  stockUnit: string,
): number | null => rules.estimate_line_total(catalogCostPerStockUnit, qty, purchaseUnit, stockUnit);

/** What a delivery of `received` costs, in piastres, not rounded (madar-inventory
 *  `delivery_cost`, the server's sum): the invoice total if given, else the unit
 *  price × the quantity, else the ordered line total pro rata. `null` when the
 *  server would refuse it (a negative cost). */
export const deliveryCost = (
  received: number,
  lineCost: number | null,
  unitCost: number | null,
  orderedLineCost: number,
  quantityOrdered: number,
): number | null => {
  const c = rules.delivery_cost(received, lineCost, unitCost, orderedLineCost, quantityOrdered);
  return typeof c === "number" ? c : null;
};

/** A quantity at the 3 dp grain the ledger stores (madar-inventory `quantity_dec`: read as printed, half away from zero). */
export const roundQty = (q: number): number => rules.quantity_dec(q);

/** Fraction digits a unit cost is shown with (EGP), always all of them:
 *  enough for 0.04568 per gram, and a whole-looking figure still reads as
 *  the exact quotient it is (0.050000, not a rounded-looking 0.05). */
const UNIT_COST_DIGITS = 6;

/** A unit cost in EGP, from piastres per unit, at a fixed [UNIT_COST_DIGITS]. */
export const formatUnitCost = (piastresPerUnit: number): string =>
  fmtNumber(piastresPerUnit / 100, {
    minimumFractionDigits: UNIT_COST_DIGITS,
    maximumFractionDigits: UNIT_COST_DIGITS,
  });

// ── Last price (a new PO line's default) ─────────────────────────────────────

/** The last price paid for an ingredient, in piastres per `unit` (the server
 *  converts it into every unit a line can use); `null` when it does not
 *  convert to that unit, so the line offers no default rather than a wrong one. */
export const lastPriceIn = (lp: Pick<LastPrice, "prices"> | null | undefined, unit: string): number | null => {
  const u = unit.trim().toLowerCase();
  return lp?.prices.find((p) => p.unit.trim().toLowerCase() === u)?.unit_price ?? null;
};

/** A line's default total from the last price, whole piastres: the price ×
 *  the quantity as the server stores it (3 dp). `null` until a quantity is typed. */
export const lastPriceLineTotal = (unitPrice: number, qty: number): number | null =>
  Number.isFinite(qty) && qty > 0 ? Math.round(unitPrice * roundQty(qty)) : null;

// ── Stock counts ─────────────────────────────────────────────────────────────

/**
 * A counted row is flagged when it is SHORT of book stock by at least the org
 * tolerance percent (exact, in thousandths), or counted at double the book or
 * more. A smaller surplus, stock counted where the book has none included, is
 * not flagged (owner, 2026-12-03; madar-shared v0.18.0); a book below zero
 * reads as none (owner, 2026-12-05; v0.20.2). Flagged rows need a
 * `variance_reason` before finalize (the backend runs
 * the same rule against the same live book figure and answers 409 otherwise).
 */
export const isVarianceFlagged = (book: number, counted: number | null | undefined, thresholdPct: number): boolean =>
  counted != null && rules.is_variance_flagged(book, counted, thresholdPct);

/**
 * A count row's cost per unit: the exact figure when the count kept it (a gram
 * of flour is 0.4 piastres, which the whole figure reads as 0), else the whole
 * one; null when unknown.
 */
export function rowUnitCost(row: { unit_cost?: number | null; unit_cost_exact?: number | null }): number | null {
  return row.unit_cost_exact ?? row.unit_cost ?? null;
}

/** Parse a count input; empty or non-numeric means "not counted". */
export function parseCount(raw: string | undefined): number | null {
  if (raw == null || raw.trim() === "") return null;
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : null;
}

/**
 * The `PUT /stocktakes/{id}/items` payload from the editor's local state: one
 * entry per row that has a count, carrying its reason when one was picked.
 * Rows outside the snapshot (found items) are included the same way. A row
 * cleared on screen that the server still holds a figure for (`held`) is sent
 * as `counted_qty: null`, which un-counts it, so finalize agrees with the screen.
 */
export function buildCountPayload(
  rowIds: string[],
  counts: Record<string, string>,
  reasons: Record<string, string>,
  held: ReadonlySet<string> = new Set(),
): ItemCountInput[] {
  const out: ItemCountInput[] = [];
  for (const id of rowIds) {
    const qty = parseCount(counts[id]);
    if (qty != null) out.push({ org_ingredient_id: id, counted_qty: qty, variance_reason: reasons[id] || null });
    else if (held.has(id)) out.push({ org_ingredient_id: id, counted_qty: null });
  }
  return out;
}

/** Names of counted rows that are flagged but carry no reason yet. */
export function missingReasons(
  items: Pick<StocktakeItem, "org_ingredient_id" | "ingredient_name" | "book_qty">[],
  counts: Record<string, string>,
  reasons: Record<string, string>,
  thresholdPct: number,
): string[] {
  return items
    .filter((it) => {
      const counted = parseCount(counts[it.org_ingredient_id]);
      return counted != null && isVarianceFlagged(it.book_qty, counted, thresholdPct) && !reasons[it.org_ingredient_id];
    })
    .map((it) => it.ingredient_name);
}

export const isOpenStocktake = (status: string): boolean => status === "in_progress" || status === "draft";

/** True when the branch has never finalized a count — the first-run entrance. */
export function needsFirstCount(stocktakes: Pick<Stocktake, "status">[] | undefined): boolean {
  if (!stocktakes) return false;
  return !stocktakes.some((s) => s.status === "finalized");
}

const COUNT_DUE_DAYS = 14;

/** Catalog rows a branch should count: never counted, or older than the window. */
export function countsDue(rows: Pick<BranchStockRow, "last_counted_at">[], now = Date.now()): number {
  const window = COUNT_DUE_DAYS * 86_400_000;
  return rows.filter((r) => r.last_counted_at == null || now - new Date(r.last_counted_at).getTime() > window).length;
}

// ── Badge styles ─────────────────────────────────────────────────────────────

export const PO_STATUS_TONES: Record<string, StatusTone> = {
  draft: "neutral",
  to_approve: "warning",
  ordered: "accent",
  partially_received: "warning",
  received: "success",
  cancelled: "danger",
};

export const STOCKTAKE_STATUS_TONES: Record<string, StatusTone> = {
  draft: "neutral",
  in_progress: "accent",
  finalized: "success",
  cancelled: "danger",
};

/**
 * Where a waste log line came from: the till (`pos`), the dashboard, a refunded
 * sale (`refund`: the food was served, so its stock stays deducted and counts
 * as waste), or a made order voided before voids always restocked (`order`).
 * Older backends send no source: a line tied to an order is a void, anything
 * else was entered here.
 */
export type WasteSource = "pos" | "dashboard" | "refund" | "order";

export function wasteSource(m: {
  waste_source?: string | null;
  source_type?: string | null;
}): WasteSource {
  if (
    m.waste_source === "pos" ||
    m.waste_source === "order" ||
    m.waste_source === "refund" ||
    m.waste_source === "dashboard"
  ) {
    return m.waste_source;
  }
  if (m.source_type === "refund") return "refund";
  return m.source_type === "order" ? "order" : "dashboard";
}

/** When it happened: on the device for a till's queued waste, else when it was posted. */
export function wasteWhen(m: { occurred_at?: string | null; created_at: string }): string {
  return m.occurred_at ?? m.created_at;
}

/**
 * A queued waste reaches the server later than it happened. The log shows the
 * receive time as secondary info only when the gap is meaningful: more than
 * {@link RECEIVED_LATE_MS} (5 minutes) either way. Null otherwise.
 */
const RECEIVED_LATE_MS = 5 * 60 * 1000;

export function wasteReceivedLate(m: {
  occurred_at?: string | null;
  received_at?: string | null;
  created_at: string;
}): string | null {
  const received = m.received_at ?? m.created_at;
  if (!m.occurred_at) return null;
  const gap = Math.abs(Date.parse(received) - Date.parse(m.occurred_at));
  return Number.isFinite(gap) && gap > RECEIVED_LATE_MS ? received : null;
}

/** Stock below zero is allowed (a till that was offline could not know), and always shown as such. */
export function isBelowZero(onHand: number | null | undefined): boolean {
  return onHand != null && Number.isFinite(onHand) && onHand < 0;
}

// ── Transfers (WAREHOUSE_DESIGN.md) ──────────────────────────────────────────

export type TransferAction = Action;
const TRANSFER_ACTIONS: TransferAction[] = ["edit", "accept", "decline", "dispatch", "receive", "cancel"];
const TRANSFER_STATUSES: string[] = ["requested", "draft", "dispatched", "received", "cancelled"] satisfies TransferStatus[];

/**
 * Which side may take an action in a status, and the capability it needs
 * (madar_inventory::transfer::step), so the drawer offers only what the server
 * would allow; null when the action is closed. The server still decides.
 */
export const transferStep = (status: string, a: TransferAction): { side: Side; cap: Capability } | null =>
  // A status this build does not know opens nothing (the wasm throws on it).
  TRANSFER_STATUSES.includes(status)
    ? (rules.transfer_step(status as TransferStatus, a) as { side: Side; cap: Capability } | null)
    : null;

/**
 * Actions open to someone who works at `myBranches` (owners: every location)
 * and holds the capability AT the acting side's location (`can(cap, at)`),
 * which is where the server checks it.
 */
export function transferActions(
  t: Pick<StockTransfer, "status" | "source_branch_id" | "destination_branch_id">,
  myBranches: Set<string>,
  can: (cap: Capability, at: string) => boolean = () => true,
): TransferAction[] {
  return TRANSFER_ACTIONS.filter((a) => {
    const step = transferStep(t.status, a);
    if (!step) return false;
    const at = step.side === "source" ? t.source_branch_id : t.destination_branch_id;
    return myBranches.has(at) && can(step.cap, at);
  });
}

/**
 * One received line, judged as the server judges it
 * (madar_inventory::transfer::check_receive_line): in whole thousandths; more
 * than was sent needs a note; `difference` = received − sent.
 */
export function checkReceiveLine(
  sent: number,
  got: number,
  note: string | null | undefined,
): LineCheck | { refused: ReceiveRefusal } {
  const r = rules.check_receive_line(sent, got, note);
  return typeof r === "string" ? { refused: r } : r;
}

export const TRANSFER_TONES: Record<string, StatusTone> = {
  requested: "info",
  draft: "neutral",
  dispatched: "accent",
  received: "success",
  cancelled: "danger",
};

// ── Purchasing: where it is delivered, and what a reorder suggests ────────────

export type PlaceGroupKey = "factory" | "warehouse" | "branch";

/** The live locations a PO can be delivered to, grouped Factories / Warehouses / Branches (empty groups left out). */
export function groupPlaces(places: Branch[]): { key: PlaceGroupKey; items: Branch[] }[] {
  const live = places.filter((b) => b.is_active);
  const groups: { key: PlaceGroupKey; items: Branch[] }[] = [
    // A factory is its own kind (owner, 2026-12-19, RELEASE-D §5.1b).
    { key: "factory", items: live.filter((b) => b.kind === "factory") },
    { key: "warehouse", items: live.filter((b) => b.kind === "warehouse") },
    { key: "branch", items: live.filter((b) => b.kind === "branch") },
  ];
  return groups.filter((g) => g.items.length > 0);
}

type ReorderLineRow = ReorderSuggestion["lines"][number];

/** The PO lines a reorder group prefills: covered and zero lines are skipped;
 *  an item with a pack is ordered in packs ("10 sacks"), else in its base unit. */
export function reorderPrefillLines(
  lines: ReorderLineRow[],
): { org_ingredient_id: string; quantity_ordered: number; purchase_unit?: string }[] {
  return lines
    .filter((l) => !l.covered && l.suggested_qty > 0)
    .map((l) =>
      l.pack_unit && l.suggested_packs != null
        ? { org_ingredient_id: l.org_ingredient_id, quantity_ordered: l.suggested_packs, purchase_unit: l.pack_unit }
        : { org_ingredient_id: l.org_ingredient_id, quantity_ordered: l.suggested_qty },
    );
}

// ── Purchase orders: what each status allows (the rows' and the sheet's one list) ──

export type PoAction = "edit" | "submit" | "approve" | "reject" | "send" | "receive" | "close_short" | "cancel" | "return";

/**
 * The steps open to this person on this order, in display order. With the
 * `payables` module off it is today's screen exactly: Place order, Receive,
 * Cancel. With it on: Edit, Submit, Approve / Send back, Send, Close short,
 * Return too. Mirrors madar-shared's PO status step table (the server decides).
 */
export function poActions(
  po: { status: string },
  o: { payables: boolean; canEdit: boolean; canApprove: boolean },
): PoAction[] {
  const s = po.status;
  const out: PoAction[] = [];
  if (!o.payables) {
    if (!o.canEdit) return out;
    if (s === "draft") out.push("submit");
    if (s === "ordered" || s === "partially_received" || s === "draft") out.push("receive");
    if (s === "draft" || s === "ordered") out.push("cancel");
    return out;
  }
  if (s === "to_approve" && o.canApprove) out.push("approve", "reject");
  if (o.canEdit) {
    if (s === "draft" || s === "to_approve") out.push("edit");
    if (s === "draft") out.push("submit");
    if (s !== "received" && s !== "cancelled") out.push("send");
    if (s === "ordered" || s === "partially_received" || s === "draft" || (s === "to_approve" && o.canApprove)) out.push("receive");
    if (s === "partially_received") out.push("close_short");
    if (s === "received" || s === "partially_received") out.push("return");
    if (s === "draft" || s === "to_approve" || s === "ordered") out.push("cancel");
  }
  return out;
}

/** What is still to arrive on a line (madar_inventory::po::open_qty): what is not yet received of the order,
 *  plus what was sent back for replacement (still owed even after an accepted over-delivery). */
export const poLineBackorder = (l: { quantity_ordered: number; quantity_received: number; quantity_to_replace?: number | null }): number =>
  Math.max(l.quantity_ordered - l.quantity_received, 0) + Math.max(l.quantity_to_replace ?? 0, 0);
