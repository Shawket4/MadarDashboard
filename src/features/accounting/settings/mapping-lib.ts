/** The account mapping screen's tables: which role sits in which group, how a row's ref reads, which accounts a row accepts. */
import type { TFunction } from "i18next";

export const ROLE_GROUPS = [
  { key: "salesTax", roles: ["sales", "service_charge", "delivery_fees", "discounts", "refunds", "vat_output", "tips_payable"] },
  { key: "payments", roles: ["tender"] },
  { key: "cash", roles: ["till_cash", "safe_cash", "cash_over_short"] },
  {
    key: "stock",
    roles: ["inventory", "goods_in_transit", "cogs", "waste", "staff_meals", "stock_count_diff", "stock_valuation_diff", "transfer_differences", "production_variance", "production_overhead"],
  },
  { key: "suppliers", roles: ["ap", "grni", "ppv", "vat_input", "pay_method", "expense"] },
  { key: "payouts", roles: ["payout", "pay_in", "employee_advances"] },
  { key: "other", roles: ["opening_balance", "retained_earnings", "rounding"] },
] as const;

export type GroupKey = (typeof ROLE_GROUPS)[number]["key"];

export const GROUP_FALLBACK: Record<GroupKey, string> = {
  salesTax: "Sales and tax",
  payments: "Payments",
  cash: "Cash",
  stock: "Stock and production",
  suppliers: "Suppliers",
  payouts: "Till pay-outs",
  other: "Other",
};

/** The group a role belongs to; a role this screen has never heard of lands in "other". */
export function groupOf(role: string): GroupKey {
  return ROLE_GROUPS.find((g) => (g.roles as readonly string[]).includes(role))?.key ?? "other";
}

/** A mapping row as the server sends it: `ref` may be absent, which means the org default (""). */
export interface RowLike {
  role: string;
  ref?: string | null;
  ref_label?: string | null;
}

/** A row's ref with "absent" read as the org default (""). */
export const refOf = (r: { ref?: string | null }): string => r.ref ?? "";

export const rowKey = (r: { role: string; ref?: string | null }) => `${r.role}|${refOf(r)}`;

/** What a row's ref reads as: a method label, a branch, a pay-out type or pay method in words, a category. */
export function refText(r: RowLike, t: TFunction): string {
  const ref = refOf(r);
  if (ref === "") {
    if (["till_cash", "safe_cash", "inventory"].includes(r.role)) return t("accounting.common.allBranches", "All branches");
    if (r.role === "expense") return t("accounting.mapping.noCategory", "No category");
    return t("accounting.mapping.refDefault", "All");
  }
  if (r.role === "payout") return t(`tills.payoutType.${ref}`, r.ref_label || ref);
  if (r.role === "pay_method") return t(`accounting.payMethods.${ref}`, r.ref_label || ref);
  return r.ref_label || ref;
}

/** The accounts a row accepts: its allowed kinds (none listed = any), active only, plus the one it already holds. */
export function accountsFor<A extends { id: string; subtype: string; is_active: boolean }>(accounts: A[], allowed: readonly string[], currentId: string | null | undefined): A[] {
  return accounts.filter((a) => a.id === currentId || (a.is_active && (allowed.length === 0 || allowed.includes(a.subtype))));
}
