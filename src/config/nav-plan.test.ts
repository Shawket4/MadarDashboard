/**
 * Plan gating of the nav (madar-plan): a Free org does not see, and cannot
 * open by URL, the pages of a feature its plan lacks. An unknown plan reads as
 * Paid, so nothing is hidden on a guess.
 */
import { describe, expect, it } from "vitest";

import { authzFrom } from "@/data/authz/use-authz";
import { FEATURES } from "@/generated/plans";
import { setOrgAddons } from "@/lib/plan-features";

import { NAV, featureOfPath, moduleOfPath, isParent, leafVisible, type NavLeaf } from "./nav";

const everything = authzFrom(null, { platform: true });
const leaves: NavLeaf[] = NAV.flatMap((g) => g.entries.flatMap((e) => (isParent(e) ? e.children : [e])));
const shown = (plan: string | null | undefined) =>
  leaves.filter((l) => leafVisible(l, everything, ["pos", "dawam"], false, plan)).map((l) => l.to);

describe("nav features", () => {
  it("only names features the plan spec knows", () => {
    for (const l of leaves) if (l.feature) expect(FEATURES, l.to).toContain(l.feature);
  });

  it("the factory pages need the factory module and the paid inventory feature", () => {
    const factory = leaves.filter((l) => l.to.startsWith("/factory"));
    expect(factory.map((l) => l.to)).toEqual(["/factory/today", "/factory/orders", "/factory/products", "/factory/plan", "/factory/reports"]);
    for (const l of factory) expect([l.module, l.feature], l.to).toEqual(["factory", "inventory"]);
    expect(shown("paid")).not.toContain("/factory/today");
    expect(shown("free")).not.toContain("/factory/today");
  });

  it("the payables pages need the payables module and the paid inventory feature", () => {
    for (const to of ["/inventory/payables", "/reports/purchasing"]) {
      const l = leaves.find((x) => x.to === to);
      expect([l?.module, l?.feature], to).toEqual(["payables", "inventory"]);
      expect(moduleOfPath(to), to).toBe("payables");
      expect(featureOfPath(to), to).toBe("inventory");
    }
    const reports = leaves.map((l) => l.to);
    expect(reports.indexOf("/inventory/payables")).toBe(reports.indexOf("/inventory/purchasing") + 1);
    expect(reports.indexOf("/reports/purchasing")).toBe(reports.indexOf("/reports/inventory") + 1);
  });

  it("the accounting pages need the accounting module and the paid inventory feature", () => {
    const acc = leaves.filter((l) => l.to.startsWith("/accounting"));
    expect(acc.map((l) => l.to)).toEqual(["/accounting/journal", "/accounting/ledger", "/accounting/statements", "/accounting/accounts"]);
    for (const l of acc) expect([l.module, l.feature], l.to).toEqual(["accounting", "inventory"]);
    for (const to of ["/accounting/journal", "/settings/accounting"]) {
      expect(moduleOfPath(to), to).toBe("accounting");
      expect(featureOfPath(to), to).toBe("inventory");
    }
    expect(shown("paid")).not.toContain("/accounting/journal");
  });

  it("a Free org loses bookings, inventory, loyalty, Basira, kitchen setup and Dawam", () => {
    const free = shown("free");
    for (const p of ["/bookings", "/inventory/today", "/inventory/ingredients", "/reports/loyalty", "/rewards", "/rewards/card", "/rewards/notifications", "/basira", "/branch-setup", "/staff/employees", "/menu/bases"]) {
      expect(free, p).not.toContain(p);
    }
  });

  it("a Free org with the Rewards add-on gets the Rewards module", () => {
    setOrgAddons(["loyalty"]);
    try {
      const free = shown("free");
      for (const p of ["/rewards", "/rewards/members", "/rewards/programme", "/rewards/card", "/rewards/notifications", "/rewards/automations", "/reports/loyalty"]) {
        expect(free, p).toContain(p);
      }
      expect(featureOfPath("/rewards/members/m1")).toBe("loyalty");
    } finally {
      setOrgAddons([]);
    }
  });

  it("Settings › Loyalty is no longer a sidebar entry (it redirects into Rewards)", () => {
    expect(shown("paid")).not.toContain("/settings/loyalty");
  });

  it("a Free org keeps selling, the floor, the menu, tills, discounts, reports and settings", () => {
    const free = shown("free");
    for (const p of ["/", "/orders", "/tills", "/menu/items", "/discounts", "/reports/operations", "/settings", "/branches", "/devices"]) {
      expect(free, p).toContain(p);
    }
  });

  it("a paid or unknown plan hides nothing", () => {
    const all = shown("paid");
    expect(shown(null)).toEqual(all);
    expect(shown(undefined)).toEqual(all);
    expect(all).toContain("/floor");
    expect(all).toContain("/inventory/today");
  });

  it("the URL of a gated page names its feature, detail routes and aliases included", () => {
    expect(featureOfPath("/floor")).toBe("floor");
    expect(featureOfPath("/inventory/counts/abc")).toBe("inventory");
    expect(featureOfPath("/inventory")).toBe("inventory");
    expect(featureOfPath("/settings/brand/")).toBe("branding");
    expect(featureOfPath("/staff/employees")).toBe("dawam");
    expect(featureOfPath("/factory/orders/abc")).toBe("inventory");
    expect(moduleOfPath("/factory/orders/abc")).toBe("factory");
    expect(featureOfPath("/orders")).toBeUndefined();
    expect(featureOfPath("/settings")).toBeUndefined();
    expect(featureOfPath("/settings/payment-methods")).toBeUndefined();
  });
});
