import type { TFunction } from "i18next";

import type { StatusTone } from "@/components/app/status-pill";
import { Cap, type Capability } from "@/generated/capabilities";
import { fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { TRANSFER_TONES, checkReceiveLine, transferStep, type TransferAction } from "./lib";

/**
 * Transfers v2 (Release D): the TS mirror of madar_inventory::transfer::step_for
 * and the pure helpers the new tabs and dialogs share. The vendored wasm stays
 * v0.27.0's (no new export), so the side swap, `close` and `resolve` live here.
 * The server still decides; this only keeps the UI from offering what it would refuse.
 */

// The generated models are regenerated at integration; these structural types
// name only the fields read here (guessed names: see the spec, C3).
export type Side = "source" | "destination";

export interface TransferSettings {
  transfer_rule?: string | null;
  transfer_approve_over?: number | null;
  transfer_partial_receive?: boolean | null;
  transfer_difference_review?: boolean | null;
  transfer_pricing?: string | null;
  transfer_markup_bp?: number | null;
  transfer_overdue_hours?: number | null;
}

export interface TransferLike {
  status: string;
  source_branch_id: string;
  destination_branch_id: string;
  initiated_by?: string | null;
  approval_needed?: boolean | null;
  accepted?: unknown;
  receipts?: unknown[] | null;
  differences?: { state: string }[] | null;
}

export type TransferActionV2 = TransferAction | "close" | "resolve";
const ACTIONS_V2: TransferActionV2[] = ["edit", "accept", "decline", "dispatch", "receive", "cancel", "close", "resolve"];

// ── Tabs ─────────────────────────────────────────────────────────────────────

export type TransferTab = "requested" | "draft" | "dispatched" | "differences" | "received" | "all" | "charges" | "cancelled";

/**
 * The tab bar, in order: the Release D screens' Requests · Being prepared · In transit · Differences ·
 * Received · All, Internal charges under cost-plus, and Cancelled last (decision 16b: current clients
 * use it today).
 */
export const transferTabValues = (pricing?: string | null): TransferTab[] => [
  "requested", "draft", "dispatched", "differences", "received", "all",
  ...(pricing === "cost_plus" ? (["charges"] as const) : []),
  "cancelled",
];

export const isRequestAccept = (s?: TransferSettings | null) => s?.transfer_rule === "request_accept";

/** Draft lines are fixed (a note only) under request_accept (transfer::lines_fixed). */
export const linesFixed = (s: TransferSettings | null | undefined, status: string) =>
  isRequestAccept(s) && status === "draft";

const swap = (side: Side): Side => (side === "source" ? "destination" : "source");

/** The side that may take `a` on `t`, and the capability it needs; null when closed. */
export function transferStepV2(
  t: Pick<TransferLike, "status" | "initiated_by" | "approval_needed">,
  a: TransferActionV2,
  s?: TransferSettings | null,
): { side: Side; cap: Capability } | null {
  if (a === "close") {
    return t.status === "dispatched" && s?.transfer_partial_receive ? { side: "destination", cap: Cap.inventoryTransfersEdit } : null;
  }
  if (a === "resolve") return t.status === "received" ? { side: "source", cap: Cap.inventoryTransfersApprove } : null;
  const base = transferStep(t.status, a);
  if (!base) return null;
  let side = base.side as Side;
  let cap = base.cap;
  // In `requested`, edit/cancel belong to who started it; accept/decline to the other side.
  if (t.status === "requested" && t.initiated_by === "source") side = swap(side);
  if (a === "accept" && t.approval_needed) cap = Cap.inventoryTransfersApprove;
  return { side, cap };
}

export function transferActionsV2(
  t: TransferLike,
  myBranches: Set<string>,
  can: (cap: Capability, at: string) => boolean = () => true,
  s?: TransferSettings | null,
): TransferActionV2[] {
  return ACTIONS_V2.filter((a) => {
    if (a === "resolve" && !(t.differences ?? []).some((d) => d.state === "open")) return false;
    const step = transferStepV2(t, a, s);
    if (!step) return false;
    const at = step.side === "source" ? t.source_branch_id : t.destination_branch_id;
    return myBranches.has(at) && can(step.cap, at);
  });
}

/** Who answers a request: the side that did NOT start it. */
export const acceptingBranchId = (t: Pick<TransferLike, "initiated_by" | "source_branch_id" | "destination_branch_id">) =>
  t.initiated_by === "source" ? t.destination_branch_id : t.source_branch_id;

// ── Status pill ──────────────────────────────────────────────────────────────

export function transferPill(t: Pick<TransferLike, "status" | "initiated_by" | "accepted">): { key: string; fallback: string; tone: StatusTone } {
  if (t.status === "requested" && t.initiated_by === "source") return { key: "status.proposed", fallback: "Proposed", tone: "info" };
  if (t.status === "draft" && t.accepted) return { key: "status.accepted", fallback: "Accepted", tone: "info" };
  const fallbacks: Record<string, string> = { requested: "Requested", draft: "Draft", dispatched: "In transit", received: "Received", cancelled: "Cancelled" };
  return { key: `status.${t.status}`, fallback: fallbacks[t.status] ?? t.status, tone: TRANSFER_TONES[t.status] ?? "neutral" };
}

export const transferPillLabel = (t: TFunction, tr: Pick<TransferLike, "status" | "initiated_by" | "accepted">) => {
  const p = transferPill(tr);
  return t(`inventory.transfers.${p.key}`, p.fallback);
};

export const hasReceipt = (tr: Pick<TransferLike, "receipts">) => (tr.receipts ?? []).length > 0;

// ── Requests grouping ────────────────────────────────────────────────────────

export function groupRequests<T extends TransferLike>(rows: T[], myBranches: Set<string>): { waiting: T[]; other: T[] } {
  const waiting: T[] = [];
  const other: T[] = [];
  for (const r of rows) (myBranches.has(acceptingBranchId(r)) ? waiting : other).push(r);
  return { waiting, other };
}

// ── Age, open quantity ───────────────────────────────────────────────────────

/** Hours and minutes of an age; `mm` is the minutes zero-padded to 2 digits (the Arabic wording). */
export function ageParts(minutes: number): { h: number; m: number; mm: string } {
  const total = Math.max(0, Math.floor(minutes));
  const m = total % 60;
  return { h: Math.floor(total / 60), m, mm: String(m).padStart(2, "0") };
}

/** "40 m", "1 h 0 m", "26 h 30 m" (ar "40 د", "1 س 00 د"). */
export function fmtAgeMinutes(t: TFunction, minutes: number): string {
  const { h, m, mm } = ageParts(minutes);
  return h === 0
    ? t("inventory.transfers.ageM", { m, defaultValue: `${m} m` })
    : t("inventory.transfers.ageHM", { h, m, mm, defaultValue: `${h} h ${m} m` });
}

/** What is still on the way for a line: sent minus received so far, never negative. */
export const lineOpenQty = (l: { qty_sent: number; qty_received?: number | null }) =>
  Math.max(Math.round((l.qty_sent - (l.qty_received ?? 0)) * 1000) / 1000, 0);

// ── Line value ───────────────────────────────────────────────────────────────

export const lineValue = (l: { qty_sent: number; unit_cost?: number | null }): number | null =>
  l.unit_cost == null ? null : Math.round(l.qty_sent * l.unit_cost);

// ── Dispatch ─────────────────────────────────────────────────────────────────

export type DispatchRefusal = "negative" | "more" | "less_needs_note";

/** transfer::check_dispatch_line: never more than planned; less needs a note; 0 is allowed with one. */
export function checkDispatchLine(planned: number, sent: number, note: string | null | undefined): DispatchRefusal | null {
  if (!Number.isFinite(sent) || sent < 0) return "negative";
  const p = Math.round(planned * 1000);
  const s = Math.round(sent * 1000);
  if (s > p) return "more";
  if (s < p && !(note ?? "").trim()) return "less_needs_note";
  return null;
}

export interface DispatchBody {
  lines?: { line_id: string; qty: number; note?: string | null }[];
  expected_at?: string | null;
}

/** A body only when something differs from a plain dispatch; otherwise undefined (today's call). */
export function buildDispatchBody(
  lines: { id: string; planned: number }[],
  qty: Record<string, string>,
  notes: Record<string, string>,
  expectedAt: string | null,
): DispatchBody | undefined {
  const changed = lines.filter((l) => Math.round(parseFloat(qty[l.id] ?? String(l.planned)) * 1000) !== Math.round(l.planned * 1000));
  const body: DispatchBody = {};
  if (changed.length) {
    body.lines = lines.map((l) => ({ line_id: l.id, qty: parseFloat(qty[l.id] ?? String(l.planned)), note: (notes[l.id] ?? "").trim() || null }));
  }
  if (expectedAt) body.expected_at = expectedAt;
  return body.lines || body.expected_at ? body : undefined;
}

// ── Receive ──────────────────────────────────────────────────────────────────

/** Judged against what is still open (the server checks the running sum against sent). */
export const checkReceiptLine = (open: number, got: number, note: string | null | undefined) => checkReceiveLine(open, got, note);

// ── Differences / settle ─────────────────────────────────────────────────────

export type Resolution = "loss" | "resend" | "not_sent" | "sender_correction" | "keep";
export type ChargedTo = "source" | "destination" | "carrier";

/** Short lines can be lost, re-sent or never sent; over lines take the sender's count or are kept flagged. */
export const resolutionsFor = (difference: number): Resolution[] =>
  difference < 0 ? ["loss", "resend", "not_sent"] : ["sender_correction", "keep"];

export const settleValid = (difference: number, resolution: Resolution | null, chargedTo: ChargedTo | null) =>
  !!resolution && resolutionsFor(difference).includes(resolution) && (resolution !== "loss" || !!chargedTo);

export const signedQty = (q: number, unit: string) => `${q > 0 ? "+" : q < 0 ? "−" : ""}${fmtNumber(Math.abs(q))} ${fmtUnit(unit)}`;

// ── Timeline ─────────────────────────────────────────────────────────────────

export interface TimelineEvent {
  kind: "requested" | "proposed" | "created" | "accepted" | "sent" | "receipt" | "closed" | "settled" | "received" | "cancelled";
  at: string;
  by_name: string;
  detail?: string;
}

interface TStamp { at: string; by_name: string }
interface TimelineSource {
  status: string;
  initiated_by?: string | null;
  created: TStamp;
  requested?: TStamp | null;
  accepted?: TStamp | null;
  dispatched?: TStamp | null;
  received?: TStamp | null;
  cancelled?: TStamp | null;
  closed?: (TStamp & { note?: string }) | null;
  close_note?: string | null;
  expected_at?: string | null;
  receipts?: { at: string; by_name: string; note?: string | null; lines: { line_id: string; qty: number }[] }[] | null;
  differences?: { state: string; resolved?: TStamp | null; resolution?: string | null }[] | null;
}

/** Oldest first; the caller words the details. Old transfers without receipts show their one Received stamp. */
export function buildTimeline(tr: TimelineSource): TimelineEvent[] {
  const ev: TimelineEvent[] = [];
  if (tr.requested) ev.push({ kind: tr.initiated_by === "source" ? "proposed" : "requested", at: tr.requested.at, by_name: tr.requested.by_name });
  else ev.push({ kind: "created", at: tr.created.at, by_name: tr.created.by_name });
  if (tr.accepted) ev.push({ kind: "accepted", at: tr.accepted.at, by_name: tr.accepted.by_name });
  if (tr.dispatched) ev.push({ kind: "sent", at: tr.dispatched.at, by_name: tr.dispatched.by_name, detail: tr.expected_at ?? undefined });
  const receipts = tr.receipts ?? [];
  for (const r of receipts) ev.push({ kind: "receipt", at: r.at, by_name: r.by_name });
  if (tr.closed) ev.push({ kind: "closed", at: tr.closed.at, by_name: tr.closed.by_name, detail: tr.close_note ?? undefined });
  if (tr.received && receipts.length === 0) ev.push({ kind: "received", at: tr.received.at, by_name: tr.received.by_name });
  for (const d of tr.differences ?? []) {
    if (d.state === "resolved" && d.resolved) ev.push({ kind: "settled", at: d.resolved.at, by_name: d.resolved.by_name, detail: d.resolution ?? undefined });
  }
  if (tr.cancelled) ev.push({ kind: "cancelled", at: tr.cancelled.at, by_name: tr.cancelled.by_name });
  return ev.map((e, i) => ({ e, i })).sort((a, b) => a.e.at.localeCompare(b.e.at) || a.i - b.i).map((x) => x.e);
}

// ── Approval caption ─────────────────────────────────────────────────────────

export const approvalCaptionKey = (value: number | null | undefined, limit: number | null | undefined): "under" | "over" | null =>
  limit == null ? null : (value ?? 0) >= limit ? "over" : "under";

export const fmtLimit = (p: number) => fmtMoney(p);

// ── Settings form ────────────────────────────────────────────────────────────

export interface TransferSettingsForm {
  transfer_rule: string;
  transfer_approve_over: number | null;
  transfer_partial_receive: boolean;
  transfer_difference_review: boolean;
  transfer_pricing: string;
  transfer_markup_bp: number;
  transfer_overdue_hours: number;
  /** branch id -> bp, null = follow the org. */
  markups: Record<string, number | null>;
}

export const bpToPct = (bp: number) => bp / 100;
export const pctToBp = (pct: number) => Math.round(pct * 100);

/** Only the changed transfer fields, plus the stocktake variance pct (required on PUT). */
export function buildSettingsPatch(
  current: TransferSettingsForm,
  next: TransferSettingsForm,
  variancePct: number,
): Record<string, unknown> {
  const body: Record<string, unknown> = { stocktake_variance_threshold_pct: variancePct };
  const keys = [
    "transfer_rule", "transfer_approve_over", "transfer_partial_receive", "transfer_difference_review",
    "transfer_pricing", "transfer_markup_bp", "transfer_overdue_hours",
  ] as const;
  for (const k of keys) if (current[k] !== next[k]) body[k] = next[k];
  const changed = Object.keys(next.markups).filter((id) => (current.markups[id] ?? null) !== (next.markups[id] ?? null));
  if (changed.length) body.transfer_location_markups = Object.keys(next.markups).map((id) => ({ branch_id: id, markup_bp: next.markups[id] ?? null }));
  return body;
}

// ── Location kinds: factory | warehouse | branch ─────────────────────────────

/** A stock location that is not a selling branch (a warehouse or a factory). */
export const isStockLocation = (kind: string | null | undefined) => !!kind && kind !== "branch";

export const KIND_ORDER = ["factory", "warehouse", "branch"] as const;

/** Locations grouped Factories, Warehouses, Branches (empty groups left out). */
export function groupByKind<T extends { kind?: string | null }>(items: T[]): { kind: (typeof KIND_ORDER)[number]; items: T[] }[] {
  return KIND_ORDER.map((k) => ({ kind: k, items: items.filter((i) => (i.kind === "factory" || i.kind === "warehouse" ? i.kind : "branch") === k) })).filter((g) => g.items.length);
}
