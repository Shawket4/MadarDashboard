import type { ListProductionOrdersParams, ProductionLocation } from "@/data/api/generated/models";
import type { ListValues } from "@/data/scope/list-search";
import { ordersSearch } from "./search";

/**
 * Factory request params, built in ONE place: each page reads them, so the
 * query keys stay the same wherever the same list is asked for.
 */

type OrdersValues = ListValues<typeof ordersSearch.spec>;

/** A window of orders from the newest; the table pages it (the endpoint's default is 100, max 500). */
export const ORDERS_WINDOW = 200;

export const ordersListParams = (f: Pick<OrdersValues, "tab">, limit: number = ORDERS_WINDOW): ListProductionOrdersParams => ({
  status: f.tab === "all" ? undefined : f.tab,
  limit,
  offset: 0,
});

/** The orders a person can still cancel or finish (the Today count and the tab badge). */
export const openOrdersParams = (): ListProductionOrdersParams => ({ limit: 500, offset: 0 });

/**
 * The factory location the pages work at: the scope bar's branch when it is a
 * producing location, else the first producing one (the server lists them by name).
 */
export function pickFactory(locations: ProductionLocation[] | undefined, scopeBranchId: string | null): ProductionLocation | null {
  const producing = (locations ?? []).filter((l) => l.produces);
  return producing.find((l) => l.branch_id === scopeBranchId) ?? producing[0] ?? null;
}
