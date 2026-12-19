import type { EntryKind, EntryStatus, JournalEntry, TrialBalance } from "@/data/api/generated/models";
import type { StatusTone } from "@/components/app/status-pill";
import { queryClient } from "@/data/api/query";
import { businessDate } from "@/lib/format";

/** The order the chart reads in: what the books are made of. */
export const ACCOUNT_TYPE_ORDER = ["asset", "liability", "equity", "income", "expense"] as const;

export const KIND_TONES: Record<EntryKind, StatusTone> = {
  original: "neutral",
  adjustment: "info",
  reversal: "warning",
  manual: "accent",
  opening: "accent",
};

export const STATUS_TONES: Record<EntryStatus, StatusTone> = {
  draft: "neutral",
  posted: "success",
  reversed: "warning",
};

/** First of this month and today, in the business zone: the screens' default range. */
export const defaultRange = (): { from: string; to: string } => {
  const today = businessDate();
  return { from: `${today.slice(0, 8)}01`, to: today };
};

/** From the start of the year (a statement's default). */
export const yearRange = (): { from: string; to: string } => {
  const today = businessDate();
  return { from: `${today.slice(0, 4)}-01-01`, to: today };
};

/** Written by a person (a manual or opening entry), not by the poster from a document. */
export const isManualEntry = (e: Pick<JournalEntry, "kind">): boolean => e.kind === "manual" || e.kind === "opening";

/** A draft a person may still edit, post or delete. */
export const isEditableDraft = (e: Pick<JournalEntry, "kind" | "status">): boolean => e.status === "draft" && isManualEntry(e);

/** A posted manual or opening entry that is not yet reversed: the only kind a person reverses. */
export const isReversible = (e: Pick<JournalEntry, "kind" | "status" | "reversed_by_id">): boolean =>
  e.status === "posted" && isManualEntry(e) && !e.reversed_by_id;

/** The poster wrote it from a document: no action on it, the document is corrected instead. */
export const isFromDocument = (e: Pick<JournalEntry, "kind">): boolean => !isManualEntry(e);

/** The poster moved the date past the lock date (the event happened earlier). */
export const movedPastLock = (e: Pick<JournalEntry, "date" | "event_date">): boolean => !!e.event_date && e.event_date !== e.date;

/** The trial balance's own totals agree: the server's figures, only compared here. */
export const totalsBalance = (tb: Pick<TrialBalance, "totals">): boolean => {
  const t = tb.totals;
  return t.opening_debit === t.opening_credit && t.period_debit === t.period_credit && t.closing_debit === t.closing_credit;
};

/** Every accounting read starts with this path, so one call refreshes all of them. */
export const invalidateAccounting = () =>
  queryClient.invalidateQueries({
    predicate: (q) => {
      const k = q.queryKey[0];
      return typeof k === "string" && k.startsWith("/accounting");
    },
  });

/** `YYYY-MM` of a VAT month to its first day, for the date formatter. */
export const monthStart = (month: string): string => `${month}-01`;

/** The same day a year earlier (29 Feb reads 28 Feb): the comparison's default period. */
export const yearBefore = (ymd: string): string => {
  const [y, m, d] = ymd.split("-").map(Number);
  const day = m === 2 && d === 29 ? 28 : d;
  return `${String(y - 1).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

/** English words for the enum keys, so a screen reads right before its words are merged into the locale files. */
export const EN = {
  accountTypes: { asset: "Assets", liability: "Liabilities", equity: "Equity", income: "Income", expense: "Expenses" },
  plSections: {
    revenue: "Revenue", cost_of_sales: "Cost of sales", operating_expenses: "Operating expenses", other_income: "Other income", other_expenses: "Other expenses",
  },
  plTotals: { gross_profit: "Gross profit", operating_profit: "Operating profit", net_profit: "Net profit", net_sales: "Net sales" },
} as const;
