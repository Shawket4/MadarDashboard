import { getListProductionBomsQueryOptions, getListProductionLocationsQueryOptions } from "@/data/api/generated/api";
import type { RoutePrefetchMap } from "@/lib/route-prefetch";

/**
 * Sidebar/palette intent prefetch for the factory area. Every factory page
 * first reads the org's factories (`useFactory`: which location it works at),
 * so that list is what is worth warming; the page's own reads key on the
 * factory it picks from it. Products also reads the active BOMs (org-wide,
 * no factory needed), with the same params as `products-page.tsx`.
 */
const locations: RoutePrefetchMap[string] = (qc, { orgId }) => {
  if (orgId) void qc.prefetchQuery(getListProductionLocationsQueryOptions(orgId));
};

export const routes: RoutePrefetchMap = {
  "/factory/today": locations,
  "/factory/orders": locations,
  "/factory/plan": locations,
  "/factory/reports": locations,
  "/factory/products": (qc, ctx) => {
    locations(qc, ctx);
    if (ctx.orgId) void qc.prefetchQuery(getListProductionBomsQueryOptions(ctx.orgId, {}));
  },
};
