import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { getGetLoyaltyTapSettingsQueryKey, getGetMyAuthzQueryKey } from "@/data/api/generated/api";
import { tapSettingsParams } from "@/features/rewards/tap/util";
import { Cap } from "@/generated/capabilities";
import type { PrefetchCtx } from "@/lib/route-prefetch";
import { routes } from "./rewards";

const ctx = (over: Partial<PrefetchCtx>): PrefetchCtx => ({ orgId: "o1", branchId: "b1", from: null, to: null, preset: "today", ...over });

function warmed(over: Partial<PrefetchCtx>, caps: string[] = []) {
  const qc = new QueryClient();
  qc.setQueryData(getGetMyAuthzQueryKey(), { capabilities: caps });
  const spy = vi.spyOn(qc, "prefetchQuery").mockResolvedValue(undefined);
  routes["/rewards/programme"](qc, ctx(over));
  return spy.mock.calls.map(([o]) => JSON.stringify(o.queryKey));
}

const TAP = JSON.stringify(getGetLoyaltyTapSettingsQueryKey(tapSettingsParams("b1")));

describe("rewards prefetch: tap to identify", () => {
  it("warms a branch's tap settings on Join codes, with the card's own key, for who may manage them", () => {
    expect(warmed({ search: { tab: "codes" } }, [Cap.loyaltyTapManage])).toContain(TAP);
  });

  it("warms nothing of it without the capability, in All branches, or on another tab", () => {
    expect(warmed({ search: { tab: "codes" } }, [Cap.loyaltyRead])).not.toContain(TAP);
    expect(warmed({ search: { tab: "codes" }, branchId: null }, [Cap.loyaltyTapManage]).join()).not.toContain("/loyalty/taps");
    expect(warmed({ search: { tab: "programme" } }, [Cap.loyaltyTapManage])).not.toContain(TAP);
  });

  it("never warms a stand's code", () => {
    expect(warmed({ search: { tab: "codes" } }, [Cap.loyaltyTapManage]).join()).not.toContain("/qr");
  });
});
