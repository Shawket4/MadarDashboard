import { defineListSearch, param } from "@/data/scope/list-search";

/** Menu › Pricing & availability: tab, searches and pages in the URL (data/scope/list-search.ts). */
export const pricingSearch = defineListSearch("/menu/pricing", {
  // `stops`: the branch's named stops on each dose dial (only offered when the organisation has a dose group).
  tab: param.enum(["items", "addons", "stops"], "items", { keepsPage: true }),
  q: param.string(),
  page: param.page(),
  aq: param.string(),
  apage: param.page(),
});
