import { describe, expect, it } from "vitest";

import { authzFrom } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";

import { voidAccess } from "./void-access";

const authz = (caps: string[], limits: Record<string, unknown> = {}) =>
  authzFrom({ user_id: "me", epoch: 0, spec_version: 0, owner: false, platform: false, role_kinds: [], capabilities: caps, ask_manager: [], limits: limits as never });

const at = Date.parse("2026-12-11T10:30:00Z");
const sale = (over: Partial<{ teller_id: string; created_at: string }> = {}) => ({ teller_id: "me", created_at: "2026-12-11T10:25:00Z", ...over });

describe("voidAccess", () => {
  it("without orders.void there is nothing to offer", () => {
    expect(voidAccess(authz([]), sale(), "me", at)).toBe("none");
  });

  it("held with no limits: any sale", () => {
    expect(voidAccess(authz([Cap.ordersVoid]), sale({ teller_id: "other", created_at: "2026-01-01T00:00:00Z" }), "me", at)).toBe("allowed");
  });

  it("own-sales only: someone else's sale is over the limit", () => {
    const a = authz([Cap.ordersVoid], { [Cap.ordersVoid]: { own: true } });
    expect(voidAccess(a, sale(), "me", at)).toBe("allowed");
    expect(voidAccess(a, sale({ teller_id: "other" }), "me", at)).toBe("over_limit");
  });

  it("a maximum age in whole minutes, as the server counts it", () => {
    const a = authz([Cap.ordersVoid], { [Cap.ordersVoid]: { max_age_minutes: 10 } });
    expect(voidAccess(a, sale({ created_at: "2026-12-11T10:20:00Z" }), "me", at)).toBe("allowed"); // 10 min
    expect(voidAccess(a, sale({ created_at: "2026-12-11T10:19:01Z" }), "me", at)).toBe("allowed"); // 10:59 → 10
    expect(voidAccess(a, sale({ created_at: "2026-12-11T10:19:00Z" }), "me", at)).toBe("over_limit"); // 11
  });
});
