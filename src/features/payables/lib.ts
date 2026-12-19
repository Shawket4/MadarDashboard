/**
 * Payables: the pure helpers every screen shares. No React, no network: the
 * allocation preview, the match sentences, the statement's formula, the
 * schedule's cash sum and the basis-point conversions live here so they can be
 * tested on their own.
 *
 * Money is integer piastres. Percentages travel as basis points (bp, 100 = 1%).
 */
import type {
  DocMatch, DocMatchLine, DocStatus, MatchWarning, PayState, PaymentStatus,
} from "@/data/api/generated/models";
import { queryClient } from "@/data/api/query";
import { fmtMoney, fmtNumber } from "@/lib/format";
import type { StatusTone } from "@/components/app/status-pill";

// ── Basis points ─────────────────────────────────────────────────────────────

/** 250 bp -> "2.5%" (up to `digits` decimals, two by default, none when whole). */
export const fmtBp = (bp: number, digits = 2): string => `${fmtNumber(bp / 100, { maximumFractionDigits: digits })}%`;

/** The percent text a person types ("2.5") as bp, or null when it is not a percent in 0..100. */
export const percentTextToBp = (text: string): number | null => {
  const s = text.trim().replace(",", ".");
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const n = Math.round(Number(s) * 100);
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? n : null;
};

/** bp -> the percent text to edit: exact, no float noise (250 -> "2.5", 200 -> "2"). */
export const bpToPercentText = (bp: number): string => {
  const whole = Math.trunc(bp / 100);
  const frac = String(Math.abs(bp) % 100).padStart(2, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : String(whole);
};

// ── Tones ────────────────────────────────────────────────────────────────────

export const PAY_STATE_TONES: Record<PayState, StatusTone> = {
  not_paid: "warning",
  partial: "accent",
  paid: "success",
};

export const DOC_STATUS_TONES: Record<DocStatus, StatusTone> = {
  draft: "neutral",
  posted: "success",
  reversed: "danger",
  cancelled: "neutral",
};

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, StatusTone> = {
  draft: "neutral",
  posted: "success",
  reversed: "danger",
  cancelled: "neutral",
};

// ── Dates ────────────────────────────────────────────────────────────────────

/** Whole days from `a` to `b` (both YYYY-MM-DD), calendar arithmetic in UTC so no zone moves it. */
export const daysBetween = (a: string, b: string): number => {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
};

// ── Payment allocation preview ───────────────────────────────────────────────

/** One open installment a payment can be set against. */
export interface OpenLine {
  installment_id: string;
  doc_id: string;
  ref: string;
  due_date: string;
  /** Still open, piastres. */
  residual: number;
}

export interface AllocationRow extends OpenLine {
  /** Set against it, piastres. */
  amount: number;
  /** Open after this payment. */
  after: number;
}

/**
 * Oldest due first (due date, then ref, then installment id for a stable order),
 * each takes min(open, what is left of the payment). Whatever is left stays on account.
 */
export function autoAllocate(lines: OpenLine[], amount: number): { rows: AllocationRow[]; onAccount: number } {
  const sorted = [...lines].sort(
    (a, b) => a.due_date.localeCompare(b.due_date) || a.ref.localeCompare(b.ref) || a.installment_id.localeCompare(b.installment_id),
  );
  let left = Math.max(0, amount);
  const rows = sorted.map((l) => {
    const take = Math.min(l.residual, left);
    left -= take;
    return { ...l, amount: take, after: l.residual - take };
  });
  return { rows, onAccount: left };
}

/**
 * The preview once a person has edited some amounts: `edits` (installment id ->
 * piastres) override the automatic ones. `over` is true when the lines add up to
 * more than the payment; a line is never set above what it has open.
 */
export function withEdits(
  auto: { rows: AllocationRow[]; onAccount: number },
  amount: number,
  edits: Record<string, number>,
): { rows: AllocationRow[]; onAccount: number; over: boolean } {
  const rows = auto.rows.map((r) => {
    const raw = edits[r.installment_id];
    if (raw === undefined) return r;
    const take = Math.max(0, Math.min(raw, r.residual));
    return { ...r, amount: take, after: r.residual - take };
  });
  const sum = rows.reduce((s, r) => s + r.amount, 0);
  return { rows, onAccount: Math.max(0, amount - sum), over: sum > amount };
}

/** What goes to the server: only lines with something set against them. */
export const allocationsPayload = (rows: AllocationRow[]) =>
  rows.filter((r) => r.amount > 0).map((r) => ({ installment_id: r.installment_id, amount: r.amount }));

// ── Match panel sentences ────────────────────────────────────────────────────

export interface Sentence {
  key: string;
  fallback: string;
  params: Record<string, string>;
  /** warn = a warning, ok = a match. */
  tone: "warn" | "ok";
}

const PRICE_FALLBACK = {
  priceAboveOrder: "Price {{pct}} above the order. Your tolerance is {{tol}}. Price difference: {{amount}}.",
  priceBelowOrder: "Price {{pct}} below the order. Your tolerance is {{tol}}. Price difference: {{amount}}.",
  priceAboveReceipt: "Price {{pct}} above the receipt. Your tolerance is {{tol}}. Price difference: {{amount}}.",
  priceBelowReceipt: "Price {{pct}} below the receipt. Your tolerance is {{tol}}. Price difference: {{amount}}.",
} as const;

/** The sentence a warning reads as. */
export function warningSentence(w: MatchWarning, supplierName = ""): Sentence {
  if (w.kind === "price_off") {
    const above = w.diff_bp >= 0;
    const key = `${above ? "priceAbove" : "priceBelow"}${w.against === "receipt" ? "Receipt" : "Order"}` as keyof typeof PRICE_FALLBACK;
    return {
      key: `payables.match.${key}`,
      fallback: PRICE_FALLBACK[key],
      // A price difference reads at one decimal ("2.7%", as the approved visual; Flutter the same).
      params: { pct: fmtBp(Math.abs(w.diff_bp), 1), tol: fmtBp(w.tolerance_bp), amount: fmtMoney(Math.abs(w.amount)) },
      tone: "warn",
    };
  }
  if (w.kind === "qty_over") {
    const received = w.base === "received";
    return {
      key: received ? "payables.match.qtyOverReceived" : "payables.match.qtyOverOrdered",
      fallback: received
        ? "{{over}} billed, not received. {{billed}} billed, {{base}} received."
        : "{{over}} billed beyond the order. {{billed}} billed, {{base}} ordered.",
      params: { over: fmtNumber(w.over_qty), billed: fmtNumber(w.billed_qty), base: fmtNumber(w.base_qty) },
      tone: "warn",
    };
  }
  return {
    key: "payables.match.duplicate",
    fallback: "Invoice {{number}} was already posted for {{supplier}} on {{ref}}.",
    params: { number: "", supplier: supplierName, ref: w.other_ref },
    tone: "warn",
  };
}

/** The sentences under a match line: its warnings, and "Quantity matches" when none is about quantity. */
export function lineSentences(line: DocMatchLine, supplierName = ""): Sentence[] {
  const out = line.warnings.map((w) => warningSentence(w, supplierName));
  if (!line.warnings.some((w) => w.kind === "qty_over")) {
    out.push({
      key: "payables.match.qtyOk",
      fallback: "Quantity matches. {{ordered}} ordered, {{received}} received, {{billed}} billed.",
      params: { ordered: fmtNumber(line.ordered_qty), received: fmtNumber(line.received_qty), billed: fmtNumber(line.billed_qty) },
      tone: "ok",
    });
  }
  return out;
}

/** Posting needs an approver, and may this person be that approver? */
export const postMode = (m: Pick<DocMatch, "blocks_posting" | "can_approve"> | undefined): "post" | "approve" | "blocked" =>
  !m || !m.blocks_posting ? "post" : m.can_approve ? "approve" : "blocked";

// ── Statement ────────────────────────────────────────────────────────────────

export interface StatementTotals {
  opening: number;
  debit: number;
  credit: number;
  closing: number;
  /** Closing = opening + credit - debit, worked out again from the figures. */
  consistent: boolean;
}

export function statementTotals(s: { opening_balance: number; total_debit: number; total_credit: number; closing_balance: number }): StatementTotals {
  const closing = s.opening_balance + s.total_credit - s.total_debit;
  return { opening: s.opening_balance, debit: s.total_debit, credit: s.total_credit, closing: s.closing_balance, consistent: closing === s.closing_balance };
}

// ── Schedule ─────────────────────────────────────────────────────────────────

/** The cash the selected lines need: Σ (open − already scheduled) of the ticked installments. */
export const selectedCash = (
  lines: { installment_id: string; residual: number; scheduled: number }[],
  selected: ReadonlySet<string>,
): number => lines.reduce((s, l) => (selected.has(l.installment_id) ? s + Math.max(0, l.residual - l.scheduled) : s), 0);

// ── Cache ────────────────────────────────────────────────────────────────────

/** Everything payables shows, plus what a till payment touches. */
export const invalidatePayables = () =>
  queryClient.invalidateQueries({
    predicate: (q) => {
      const k = q.queryKey[0];
      return typeof k === "string" && (k.startsWith("/purchasing") || k.startsWith("/tills") || k.startsWith("/reports"));
    },
  });

// ── Changing what a payment or credit is set against ─────────────────────────

/** The part of an allocation a person edits. */
export interface CurrentAllocation {
  installment_id: string;
  to_ref: string;
  amount: number;
  released_on?: string | null;
}

/** Only live allocations count; the server replaces the whole set. */
export const liveAllocations = <A extends { released_on?: string | null }>(all: A[]): A[] => all.filter((a) => !a.released_on);

/** Current amounts by installment, the dialog's starting edits. */
export const prefillEdits = (all: CurrentAllocation[]): Record<string, number> =>
  Object.fromEntries(liveAllocations(all).map((a) => [a.installment_id, a.amount]));

/**
 * The lines the dialog lists: what is open now, plus what this document already
 * holds (its own allocation is not "open" any more, but is free to move), and
 * installments it holds that are fully paid and so absent from the open list.
 *
 * `counted` = the server already subtracts these allocations from the open
 * amounts: true for a POSTED payment or credit. A DRAFT payment's allocations
 * are only a plan the server does not count, so nothing is added back.
 */
export function linesWithCurrent(open: OpenLine[], all: CurrentAllocation[], counted = true): OpenLine[] {
  const live = liveAllocations(all);
  const byId = new Map(open.map((l) => [l.installment_id, { ...l }]));
  for (const a of live) {
    const l = byId.get(a.installment_id);
    if (l) {
      if (counted) l.residual += a.amount;
    } else if (counted) {
      byId.set(a.installment_id, { installment_id: a.installment_id, doc_id: "", ref: a.to_ref, due_date: "", residual: a.amount });
    }
  }
  return [...byId.values()];
}

/** The dialog's preview: every line at its edit (prefilled), capped by its own capacity. */
export const reallocationPreview = (lines: OpenLine[], capacity: number, edits: Record<string, number>) =>
  withEdits(autoAllocate(lines, 0), capacity, edits);
