import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { FREE, PAID_FEATURES, parsePlansToml } from "@/lib/plans";
import { PLAN_PRICES } from "@/lib/pricing";

const toml = `
[features.inventory]
groups = ["inventory", "purchasing"]
[features.floor]
caps = ["tickets.*"]
[features.basira]
groups = []
[plans.free]
features = ["floor"]
limits = { branches = 1, pos_devices_per_branch = 1, kds_devices = 0, waiter_devices = 0 }
realtime = false
[plans.paid]
features = ["*"]
limits = {}
realtime = true
`;

describe("the plan facts the site states", () => {
  it("reads the plan spec's features and Free's ceiling", () => {
    expect(parsePlansToml(toml)).toEqual({
      features: ["inventory", "floor", "basira"],
      free: { features: ["floor"], limits: { branches: 1, pos_devices_per_branch: 1, kds_devices: 0, waiter_devices: 0 }, realtime: false },
    });
  });
  it("says Free is one branch, one till, with the floor", () => {
    expect(FREE).toEqual({ branches: 1, tills: 1, kitchenScreens: 0, waiterHandhelds: 0, features: ["floor"] });
    expect(PAID_FEATURES).toEqual(["inventory", "loyalty", "online", "bookings", "kitchen", "dawam", "branding", "basira"]);
  });

  // The product's own definitions, when their checkouts are on this machine (they are not in CI).
  const spec = "/home/apex/ClaudeProjects/madar-shared/authz/spec/plans.toml";
  it.skipIf(!existsSync(spec))("matches madar-shared's plans.toml", () => {
    const plans = parsePlansToml(readFileSync(spec, "utf8"));
    expect(plans.free.features).toEqual(FREE.features);
    expect(plans.free.limits).toEqual({ branches: FREE.branches, pos_devices_per_branch: FREE.tills, kds_devices: FREE.kitchenScreens, waiter_devices: FREE.waiterHandhelds });
    expect(plans.free.realtime).toBe(false);
    expect(plans.features.filter((f) => !plans.free.features.includes(f)).sort()).toEqual([...PAID_FEATURES].sort());
  });
  const mcp = "/home/apex/ClaudeProjects/MadarRust/src/mcp.rs";
  it.skipIf(!existsSync(mcp))("states the monthly prices the backend's about_madar states", () => {
    const source = readFileSync(mcp, "utf8");
    const price = (name: string) => Number(new RegExp(`"name": "${name}", "monthly_egp_per_branch": (\\d+)`).exec(source)?.[1]);
    expect(price("Essential Café")).toBe(PLAN_PRICES.essential.monthly);
    expect(price("Advanced Operation")).toBe(PLAN_PRICES.advanced.monthly);
  });
});
