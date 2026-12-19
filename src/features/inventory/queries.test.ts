import { describe, expect, it } from "vitest";
import { hashKey, QueryClient } from "@tanstack/react-query";

import { getListPurchaseLastPricesQueryKey, getListPurchaseOrdersQueryKey, getListTransfersQueryKey, getReorderSuggestionsQueryKey } from "@/data/api/generated/api";
import { withDefaults } from "@/data/scope/list-search";
import { ALL_BRANCHES_ID } from "@/data/scope/use-scope";
import {
  TRANSFERS_WINDOW,
  WASTE_WINDOW,
  lastPricesParams,
  prefetchPurchasing,
  prefetchTransfers,
  purchaseOrdersParams,
  purchasingTab,
  transfersListParams,
  wasteListParams,
} from "./queries";
import { purchasingSearch, transfersSearch } from "./search";

const ctx = { orgId: "org", branchId: null, from: null, to: null, preset: "today" as const };
const warmed = (qc: QueryClient) => qc.getQueryCache().getAll().map((q) => q.queryHash);

describe("inventory query params", () => {
  it("purchasing: 'all' status is no filter; Reorder works under All branches too", () => {
    const f = withDefaults(purchasingSearch.spec, { tab: "reorder", status: "draft" });
    expect(purchaseOrdersParams(f)).toEqual({ status: "draft" });
    expect(purchaseOrdersParams(withDefaults(purchasingSearch.spec, {}))).toEqual({ status: undefined });
    expect(purchasingTab(f, null)).toBe("reorder");
    expect(purchasingTab(f, "b1")).toBe("reorder");
  });

  it("transfers: the differences tab is not a status", () => {
    expect(transfersListParams(withDefaults(transfersSearch.spec, { tab: "differences", dir: "incoming" }))).toEqual({
      direction: "incoming",
      status: undefined,
      limit: TRANSFERS_WINDOW,
      offset: 0,
    });
    expect(transfersListParams(withDefaults(transfersSearch.spec, { tab: "draft" }))).toEqual({
      direction: undefined,
      status: "draft",
      limit: TRANSFERS_WINDOW,
      offset: 0,
    });
  });

  it("transfers and waste always send a window, so the server's silent default cut-off never applies", () => {
    expect(transfersListParams(withDefaults(transfersSearch.spec, {}), 300)).toMatchObject({ limit: 300, offset: 0 });
    expect(wasteListParams()).toEqual({ limit: WASTE_WINDOW, offset: 0 });
    expect(wasteListParams(400)).toEqual({ limit: 400, offset: 0 });
  });

  it("last prices: a supplier filters, none is no filter", () => {
    expect(lastPricesParams("s1")).toEqual({ supplier_id: "s1" });
    expect(lastPricesParams(null)).toBeUndefined();
  });

  it("prefetch warms the page's keys (all-branches sentinel, default filters)", () => {
    const qc = new QueryClient();
    prefetchPurchasing(qc, ctx);
    prefetchTransfers(qc, ctx);
    const keys = warmed(qc);
    expect(keys).toContain(hashKey(getListPurchaseOrdersQueryKey(ALL_BRANCHES_ID, { status: undefined })));
    expect(keys).toContain(
      hashKey(getListTransfersQueryKey(ALL_BRANCHES_ID, { direction: undefined, status: undefined, limit: TRANSFERS_WINDOW, offset: 0 })),
    );
    expect(keys).not.toContain(hashKey(getReorderSuggestionsQueryKey("b1", { include_covered: true })));
    // The new-PO dialog's last prices load when it opens: the page never reads them on mount.
    expect(keys).not.toContain(hashKey(getListPurchaseLastPricesQueryKey("org", lastPricesParams(null))));
  });
});
