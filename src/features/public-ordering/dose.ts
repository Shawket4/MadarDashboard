/**
 * The dose on the storefront: an option sold in an amount the customer dials
 * (a coffee dose in grams) instead of being ticked.
 *
 * The menu carries it inside each item's pricing view (`item.pricing`, the
 * shared rule's `ItemView`): a group with an `amount` is a dose group, and
 * every number of that amount is in TICKS = amount × 10^decimals (at one
 * decimal 17.5 g is 175 and a 0.5 step is 5). Ticks keep the dial in integers,
 * where "inside the range" and "on the step" are exact.
 *
 * What a dose COSTS is not decided here: the line is priced where every line
 * is (./pricing.ts, the shared rule through WebAssembly). This module mirrors
 * only what the dial needs and the wasm package does not export, from
 * madar-shared's `madar_catalog::dose`: `format`, `from_ticks`, `clamp`,
 * `default_for` and `option_of`. Integer arithmetic throughout (dose.test.ts).
 */
import type { CatalogItem } from "./types";

/** A dose group's rule, in ticks (the shared rule's `AmountView`). */
export interface DoseRule {
  /** The least it may be. 0 lets the drink be made without. */
  min: number;
  max: number;
  /** The dial moves in multiples of this, counted from `min`. */
  step: number;
  /** Where the dial starts when the size names no amount of its own. */
  default: number;
  /** Where it starts for a size, by the size's label. */
  by_size: { label: string; amount: number }[];
  /** What one unit is called ("g"). Display only. */
  unit: string | null;
  /** How many decimal places an amount has: 0 or 1. */
  decimals: number;
}

/** One dose of an item: its group, the option it sells, and the rule. */
export interface ItemDoseView {
  groupId: string;
  optionId: string;
  rule: DoseRule;
}

interface ViewGroup {
  id?: unknown;
  amount?: Partial<DoseRule> | null;
  included?: string[] | null;
  options?: { id: string; is_active?: boolean }[] | null;
}

const int = (n: unknown, fallback: number): number => (typeof n === "number" && Number.isFinite(n) ? Math.trunc(n) : fallback);

/**
 * The item's dose groups, each with the option it sells: the group's first
 * active option the item includes (`option_of`). A dose group with nothing to
 * sell is no dial, and neither is a menu that sends no pricing view.
 */
export function itemDoses(item: Pick<CatalogItem, "pricing">): ItemDoseView[] {
  const groups = (item.pricing as { groups?: ViewGroup[] | null } | null | undefined)?.groups;
  if (!Array.isArray(groups)) return [];
  return groups.flatMap((g): ItemDoseView[] => {
    const a = g.amount;
    if (!a || typeof g.id !== "string") return [];
    const sells = (g.options ?? []).find((o) => o.is_active === true && (g.included == null || g.included.includes(o.id)));
    if (!sells) return [];
    return [
      {
        groupId: g.id,
        optionId: sells.id,
        rule: {
          min: int(a.min, 0),
          max: int(a.max, 0),
          step: int(a.step, 1),
          default: int(a.default, 0),
          by_size: Array.isArray(a.by_size) ? a.by_size : [],
          unit: typeof a.unit === "string" && a.unit.trim() ? a.unit.trim() : null,
          decimals: a.decimals === 1 ? 1 : 0,
        },
      },
    ];
  });
}

/**
 * `asked`, held to the rule (`clamp`): inside `min..=max`, on a step counted
 * from `min`, snapping DOWN — a customer is never charged for more than was
 * dialled. A rule whose `max` is not above its `min` answers `min`.
 */
export function holdTicks(rule: DoseRule, asked: number): number {
  if (rule.max <= rule.min) return rule.min;
  const step = Math.max(1, rule.step);
  const held = Math.min(rule.max, Math.max(rule.min, Math.trunc(asked)));
  return rule.min + Math.floor((held - rule.min) / step) * step;
}

/** Where the dial starts for a line of `size` (`default_for`): the size's own amount, else the group's default. */
export function startTicks(rule: DoseRule, size: string | null | undefined): number {
  const own = size == null ? undefined : rule.by_size.find((s) => s.label === size);
  return holdTicks(rule, own ? own.amount : rule.default);
}

/** `steps` steps up (or, negative, down) from `current`, stopping at the ends of the range. */
export const stepTicks = (rule: DoseRule, current: number, steps: number): number =>
  holdTicks(rule, holdTicks(rule, current) + steps * Math.max(1, rule.step));

/**
 * Ticks as a person reads them (`format`): "18" at whole numbers, "17.5" and
 * "18.0" at one decimal. Built from the integer, digit by digit: never a
 * division that could read 17.499999.
 */
export function fmtTicks(ticks: number, decimals: number): string {
  const places = decimals === 1 ? 1 : 0;
  const t = Math.abs(Math.trunc(ticks));
  const sign = ticks < 0 ? "-" : "";
  if (places === 0) return `${sign}${t}`;
  const scale = 10 ** places;
  return `${sign}${Math.floor(t / scale)}.${String(t % scale).padStart(places, "0")}`;
}

/** Ticks as the number the API takes (`amount: 17.5`): read back from the exact decimal text, so 3 ticks are 0.3. */
export const ticksToAmount = (ticks: number, decimals: number): number => Number(fmtTicks(ticks, decimals));

/** The line a dose is sold as, the way the server records it: "Coffee 17.5 g". */
export const doseText = (name: string, ticks: number, decimals: number, unit: string | null | undefined): string =>
  [name, fmtTicks(ticks, decimals), unit?.trim()].filter(Boolean).join(" ");
