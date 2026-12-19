import { defineListSearch, param } from "@/data/scope/list-search";

/**
 * Factory list state, in the URL (see data/scope/list-search.ts). The branch
 * and period are the app shell's scope (useScope), not repeated here.
 */

/** Production orders: status tab, sort and page. */
export const ordersSearch = defineListSearch("/factory/orders", {
  tab: param.enum(["draft", "in_progress", "done", "all"] as const, "all", { keepsPage: true }),
  sort: param.sort(),
  page: param.page(),
});

/** Products and BOMs: search, sort and page. */
export const productsSearch = defineListSearch("/factory/products", {
  q: param.string(),
  sort: param.sort(),
  page: param.page(),
});

/** Factory reports: the tab. */
export const factoryReportsSearch = defineListSearch("/factory/reports", {
  tab: param.enum(["yield", "variance", "costTrend", "consumption", "output"] as const, "yield"),
  sort: param.sort(),
  page: param.page(),
});
