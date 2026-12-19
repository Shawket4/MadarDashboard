import { defineListSearch, param } from "@/data/scope/list-search";

/** Payables: tab, bills filters, both tables' sort and page, statement and aging controls. */
export const payablesSearch = defineListSearch("/inventory/payables", {
  tab: param.enum(["bills", "debitNotes", "payments", "schedule", "balances", "statement", "aging", "terms"] as const, "bills", { keepsPage: true }),
  status: param.enum(["all", "draft", "posted", "reversed", "cancelled"] as const, "all"),
  pay: param.enum(["all", "not_paid", "partial", "paid"] as const, "all"),
  supplier: param.string(),
  q: param.string(),
  sort: param.sort(),
  page: param.page(),
  from: param.date(""),
  to: param.date(""),
  asOf: param.date(""),
  place: param.string(),
});

export const purchasingReportsSearch = defineListSearch("/reports/purchasing", {
  tab: param.enum(["bySupplier", "openPos", "performance", "ppv", "matchExceptions", "inputVat"] as const, "bySupplier", { keepsPage: true }),
  from: param.date(""),
  to: param.date(""),
  supplier: param.string(),
});
