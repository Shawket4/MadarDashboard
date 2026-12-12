import type { TFunction } from "i18next";

import { PayoutType } from "@/data/api/generated/models";

/**
 * What a pay-out was FOR (owner, 2026-12-12): a LABEL for the pay-outs report
 * and the shift's movement list. Nothing reads it for money: the drawer, the
 * P&L, cost of goods and stock never look at it. A pay-out with none (every
 * row from before, every till that does not ask) is "Unspecified", never a
 * guess.
 *
 * One vocabulary for every screen that names a type: the cash movement
 * dialog's chips, the till report sheet and Reports › Pay-outs.
 */

/** The five types, in the order the chips and the report list them. */
export const PAYOUT_TYPES = [
  PayoutType.expense,
  PayoutType.stock_purchase,
  PayoutType.owner_withdrawal,
  PayoutType.staff_payment,
  PayoutType.bank_deposit,
] as const satisfies readonly PayoutType[];

/** A type as the report keys it: one of the five, or "unspecified" for none. */
export type PayoutTypeKey = PayoutType | "unspecified";

/** The five, then Unspecified: every tile, column and legend in this order. */
export const PAYOUT_TYPE_KEYS: readonly PayoutTypeKey[] = [...PAYOUT_TYPES, "unspecified"];

const KNOWN = new Set<string>(PAYOUT_TYPES);

/**
 * The key for a type word from the API (a plain string there, so a word added
 * later never breaks a decode): `null` is Unspecified, an unknown word is kept
 * as itself so it is shown rather than folded into another type.
 */
export const payoutTypeKey = (type: string | null | undefined): string => (type ? type : "unspecified");

/** Whether a key is one of the five types or Unspecified (not a word from a newer server). */
export const isKnownPayoutKey = (key: string): key is PayoutTypeKey => key === "unspecified" || KNOWN.has(key);

/** The words for a type (EN/AR); a word from a newer server shows as it came. */
export function payoutTypeLabel(t: TFunction, type: string | null | undefined): string {
  switch (payoutTypeKey(type)) {
    case "expense":
      return t("tills.payoutType.expense", "Expense");
    case "stock_purchase":
      return t("tills.payoutType.stock_purchase", "Stock purchase");
    case "owner_withdrawal":
      return t("tills.payoutType.owner_withdrawal", "Owner withdrawal");
    case "staff_payment":
      return t("tills.payoutType.staff_payment", "Staff payment");
    case "bank_deposit":
      return t("tills.payoutType.bank_deposit", "Bank deposit");
    case "unspecified":
      return t("tills.payoutType.unspecified", "Unspecified");
    default:
      return String(type);
  }
}

/**
 * One colour per type, fixed (a filter never repaints the others). The chart
 * tokens in an order whose neighbours stay apart for colour-blind readers in
 * both themes; Unspecified is a neutral grey, since it is an absence, not a
 * kind of spending. Every chart also names each type in a legend.
 */
const COLORS: Record<PayoutTypeKey, string> = {
  expense: "var(--chart-1)",
  stock_purchase: "var(--chart-5)",
  owner_withdrawal: "var(--chart-4)",
  staff_payment: "var(--chart-2)",
  bank_deposit: "var(--chart-3)",
  unspecified: "color-mix(in oklab, var(--muted-foreground) 70%, var(--card))",
};

export const payoutTypeColor = (key: string): string => (isKnownPayoutKey(key) ? COLORS[key] : COLORS.unspecified);
