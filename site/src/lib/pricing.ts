/**
 * The paid plans' price list, in EGP per branch: the one place the figures live. The pricing
 * page, the copy (which builds its sentences from these, src/i18n), the JSON-LD and the
 * checks read it; nothing else writes a price out. The monthly prices are also what the
 * backend's about_madar states (MadarRust src/mcp.rs; tests/lib/plans.test.ts compares).
 * The plans' names and words are copy (src/i18n). Pure, no imports.
 */
export const PLAN_KEYS = ["essential", "advanced"] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];
export const TERMS = ["monthly", "three", "six", "year"] as const;
export type Term = (typeof TERMS)[number];
export const MONTHS: Record<Term, number> = { monthly: 1, three: 3, six: 6, year: 12 };

/** The total for each billing term. */
export const PLAN_PRICES: Record<PlanKey, Record<Term, number>> = {
  essential: { monthly: 3000, three: 8500, six: 16000, year: 30000 },
  advanced: { monthly: 3500, three: 10000, six: 19000, year: 35000 },
};

/** The package the pricing page opens on (owner): Advanced Operation for 6 months. */
export const DEFAULT_PACKAGE: { plan: PlanKey; term: Term } = { plan: "advanced", term: "six" };

export interface Package {
  /** Its name in the price list's radio group: "advanced-six". */
  value: string;
  plan: PlanKey;
  term: Term;
  total: number;
  /** The month's share of a longer term, rounded (so shown as about, ≈); null for monthly. */
  perMonth: number | null;
  /** What the term saves against paying monthly for as long. */
  save: number;
}

export const packageValue = (plan: PlanKey, term: Term): string => `${plan}-${term}`;

/** "advanced-six" → its plan and term, or null. */
export function parsePackage(value: string): { plan: PlanKey; term: Term } | null {
  const [plan, term, ...rest] = value.split("-");
  if (rest.length || !PLAN_KEYS.includes(plan as PlanKey) || !TERMS.includes(term as Term)) return null;
  return { plan: plan as PlanKey, term: term as Term };
}

/** One package: a plan for a term, with everything the page says about it. */
export function packageOf(plan: PlanKey, term: Term): Package {
  const total = PLAN_PRICES[plan][term];
  return {
    value: packageValue(plan, term),
    plan,
    term,
    total,
    perMonth: term === "monthly" ? null : Math.round(total / MONTHS[term]),
    save: PLAN_PRICES[plan].monthly * MONTHS[term] - total,
  };
}

/** "From": the lowest monthly price. */
export const fromPrice = (): number => Math.min(...PLAN_KEYS.map((k) => PLAN_PRICES[k].monthly));

/** Every price on the list. */
export const allPrices = (): number[] => PLAN_KEYS.flatMap((k) => TERMS.map((t) => PLAN_PRICES[k][t]));
