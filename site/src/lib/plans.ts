/**
 * What the site says the plans allow, as data, so a test can hold it against the product's
 * own definition (madar-shared authz/spec/plans.toml) wherever that checkout is at hand
 * (tests/lib/plans.test.ts). The words are copy; this is the claim behind them. Pure.
 */

/** Madar Free: one branch, one till, the POS with its reports, and the floor. */
export const FREE = { branches: 1, tills: 1, kitchenScreens: 0, waiterHandhelds: 0, features: ["floor"] } as const;

/** What only a paid plan has (Free's copy lists these as "what paid adds"). */
export const PAID_FEATURES = ["inventory", "loyalty", "online", "bookings", "kitchen", "dawam", "branding", "basira"] as const;

export interface PlanSpec {
  /** Every feature the spec defines, in its order. */
  features: string[];
  free: { features: string[]; limits: Record<string, number>; realtime: boolean };
}

/** The little of plans.toml the site's claims rest on: the feature names and Free's ceiling. */
export function parsePlansToml(toml: string): PlanSpec {
  const features = [...toml.matchAll(/^\[features\.([\w-]+)\]/gm)].map((m) => m[1]!);
  const free = /^\[plans\.free\]\n([\s\S]*?)(?=^\[|(?![\s\S]))/m.exec(toml)?.[1] ?? "";
  const list = /^features\s*=\s*\[([^\]]*)\]/m.exec(free)?.[1] ?? "";
  const limits = /^limits\s*=\s*\{([^}]*)\}/m.exec(free)?.[1] ?? "";
  return {
    features,
    free: {
      features: [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]!),
      limits: Object.fromEntries([...limits.matchAll(/([\w-]+)\s*=\s*(\d+)/g)].map((m) => [m[1]!, Number(m[2])])),
      realtime: /^realtime\s*=\s*true/m.test(free),
    },
  };
}
