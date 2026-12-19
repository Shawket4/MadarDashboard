/** Shared pieces of the accounting setup screens: the type/subtype tables, error words, cache refresh. */
import { AxiosError } from "axios";
import type { TFunction } from "i18next";

import { getErrorMessage } from "@/data/api/errors";
import { queryClient } from "@/data/api/query";
import i18n from "@/i18n";
import { fmtDate, fmtMoney } from "@/lib/format";

export const ACCOUNT_TYPES = ["asset", "liability", "equity", "income", "expense"] as const;
export type AccType = (typeof ACCOUNT_TYPES)[number];

/** Subtypes per type (the contract's CHECK lists, section D). */
export const SUBTYPES_BY_TYPE: Record<AccType, readonly string[]> = {
  asset: ["cash", "bank", "clearing", "receivable", "inventory", "vat_input", "current_asset", "fixed_asset"],
  liability: ["payable", "grni", "vat_output", "current_liability", "long_term_liability"],
  equity: ["equity", "retained_earnings", "opening_balance"],
  income: ["sales", "contra_sales", "other_income"],
  expense: ["cost_of_sales", "operating_expense", "other_expense"],
};

export const typeOfSubtype = (subtype: string): AccType | undefined =>
  ACCOUNT_TYPES.find((ty) => SUBTYPES_BY_TYPE[ty].includes(subtype));

/** The account's name in the app language, falling back to the other one. */
export function accountName(a: { name_en?: string | null; name_ar?: string | null; name?: string | null }, lang: "en" | "ar"): string {
  const first = lang === "ar" ? a.name_ar : a.name_en;
  const second = lang === "ar" ? a.name_en : a.name_ar;
  return first || second || a.name || "";
}

export const subtypeWord = (t: TFunction, subtype: string) => t(`accounting.subtypes.${subtype}`, subtype);

/**
 * A refusal in words. The generic reader already knows the coded sentences; the
 * two with money / dates in them are filled in here so they read as figures.
 */
export function accErrorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { code?: unknown; vars?: Record<string, unknown> } | undefined;
    const vars = data?.vars ?? {};
    if (data?.code === "ACC_DATE_LOCKED" && typeof vars.lock_date === "string")
      return i18n.t("errors.codes.ACC_DATE_LOCKED", { lock_date: fmtDate(vars.lock_date) });
    if (data?.code === "ACC_UNBALANCED" && vars.debit !== undefined && vars.credit !== undefined)
      return i18n.t("errors.codes.ACC_UNBALANCED", { debit: fmtMoney(Number(vars.debit)), credit: fmtMoney(Number(vars.credit)) });
  }
  return getErrorMessage(err);
}

/** Every accounting query (settings, accounts, mapping, entries, unposted, reports) is stale after a write. */
export function invalidateAccounting(): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/accounting"),
  });
}
