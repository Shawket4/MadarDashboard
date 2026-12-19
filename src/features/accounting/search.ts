import { defineListSearch, param } from "@/data/scope/list-search";

const KINDS = ["all", "original", "adjustment", "reversal", "manual", "opening"] as const;
const STATUSES = ["all", "draft", "posted", "reversed"] as const;

/** Journal: the date range, source, kind, status, search and page. The branch is the header scope. */
export const journalSearch = defineListSearch("/accounting/journal", {
  from: param.date(""),
  to: param.date(""),
  source: param.string(),
  kind: param.enum(KINDS, "all"),
  status: param.enum(STATUSES, "all"),
  q: param.string(),
  page: param.page(),
});

/** General ledger: one account and a date range. */
export const ledgerSearch = defineListSearch("/accounting/ledger", {
  account: param.string(),
  from: param.date(""),
  to: param.date(""),
});

/** Financial statements: the tab, each tab's dates, the comparison and the by-branch split. */
export const statementsSearch = defineListSearch("/accounting/statements", {
  tab: param.enum(["trial", "pl", "bs", "vat"] as const, "trial", { keepsPage: true }),
  from: param.date(""),
  to: param.date(""),
  asOf: param.date(""),
  compare: param.bool(false),
  cfrom: param.date(""),
  cto: param.date(""),
  byBranch: param.bool(false),
});
