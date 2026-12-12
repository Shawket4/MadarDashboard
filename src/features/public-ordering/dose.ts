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
 * `max_for`, `clamp_for`, `default_for`, `sold`, `fits`, `option_of`, and the
 * words a sold dose is written with (`format_short`, `unit_in`, `written`,
 * `stop_at`, `stop_label`, `line_name`). Integer arithmetic throughout
 * (dose.test.ts runs them against madar-shared's own `dose_vectors.json`).
 *
 * Named STOPS ("Mazboot", 1 tsp) come resolved by the server for this branch
 * and drink (`amount.stops`); an OPTIONAL dose (`amount.optional`, sugar in a
 * Turkish coffee) sells nothing until the customer touches it.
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
  /** Where it starts for a size, by the size's label, and the size's own ceiling where it has one. */
  by_size: { label: string; amount: number; max?: number | null }[];
  /** What one unit is called ("g"). Display only. */
  unit: string | null;
  /** The unit's Arabic word ("معلقة"), read in Arabic in place of `unit`; left out when the shop gave none (`AmountView.unit_ar`). */
  unit_ar?: string;
  /** How many decimal places an amount has: 0 or 1. */
  decimals: number;
  /** Untouched means none: no amount is sent and no line is made (`AmountView.optional`). */
  optional?: boolean;
  /** Named amounts on the dial, least first, each one it can rest on (`AmountView.stops`). */
  stops?: DoseStop[];
}

/** A named amount on the dial, in ticks (`DoseStop`). */
export interface DoseStop {
  label: string;
  label_ar?: string | null;
  amount: number;
}

/** One dose of an item: its group, the option it sells, and the rule. */
export interface ItemDoseView {
  groupId: string;
  optionId: string;
  rule: DoseRule;
}

interface ViewGroup {
  id?: unknown;
  amount?: (Partial<Omit<DoseRule, "stops">> & { stops?: unknown }) | null;
  included?: string[] | null;
  options?: { id: string; is_active?: boolean }[] | null;
}

/** A word as the rule reads it: trimmed, and an empty one is none. */
const trimmed = (w: unknown): string | null => (typeof w === "string" && w.trim() ? w.trim() : null);

const int = (n: unknown, fallback: number): number => (typeof n === "number" && Number.isFinite(n) ? Math.trunc(n) : fallback);

/** Is `ticks` a place the dial can rest on: inside the range and on the step counted from `min` (`fits`)? */
export function fitsTicks(rule: Pick<DoseRule, "min" | "max" | "step">, ticks: number): boolean {
  const step = Math.max(1, rule.step);
  return Number.isInteger(ticks) && ticks >= rule.min && ticks <= rule.max && (ticks - rule.min) % step === 0;
}

/** The stops a view sends, as the dial may show them: named, on the dial, least first, one per amount. */
function readStops(raw: unknown, rule: Pick<DoseRule, "min" | "max" | "step">): DoseStop[] {
  if (!Array.isArray(raw)) return [];
  const named = raw
    .flatMap((s): DoseStop[] => {
      if (!s || typeof s !== "object") return [];
      const { label, label_ar, amount } = s as { label?: unknown; label_ar?: unknown; amount?: unknown };
      if (typeof label !== "string" || !label.trim() || typeof amount !== "number" || !fitsTicks(rule, amount)) return [];
      return [{ label: label.trim(), label_ar: typeof label_ar === "string" && label_ar.trim() ? label_ar.trim() : null, amount }];
    })
    .sort((a, b) => a.amount - b.amount);
  return named.filter((s, i) => i === 0 || named[i - 1].amount !== s.amount);
}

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
    const numbers = { min: int(a.min, 0), max: int(a.max, 0), step: int(a.step, 1) };
    const stops = readStops(a.stops, numbers);
    const unitAr = trimmed(a.unit_ar);
    return [
      {
        groupId: g.id,
        optionId: sells.id,
        rule: {
          ...numbers,
          default: int(a.default, 0),
          by_size: Array.isArray(a.by_size) ? a.by_size : [],
          unit: trimmed(a.unit),
          ...(unitAr ? { unit_ar: unitAr } : {}),
          decimals: a.decimals === 1 ? 1 : 0,
          // Left out when the server sends neither (an older one, or a plain dose): the dial is as it always was.
          ...(a.optional === true ? { optional: true } : {}),
          ...(stops.length > 0 ? { stops } : {}),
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

const sizeOf = (rule: DoseRule, size: string | null | undefined) => (size == null ? undefined : rule.by_size.find((s) => s.label === size));

/**
 * The most a line of `size` may be dialled to (`max_for`): the size's own
 * ceiling (a single up to 15 g) held inside the group's range, else the
 * group's most. The server holds a sale to it, so the dial does too.
 */
export function maxTicks(rule: DoseRule, size: string | null | undefined): number {
  const own = sizeOf(rule, size)?.max;
  return typeof own === "number" && Number.isFinite(own) ? Math.min(Math.max(own, rule.min), Math.max(rule.max, rule.min)) : rule.max;
}

/** `asked`, held to the range of a line of `size` (`clamp_for`): under the size's own ceiling too. */
export function holdFor(rule: DoseRule, size: string | null | undefined, asked: number): number {
  const max = maxTicks(rule, size);
  if (max === rule.max) return holdTicks(rule, asked);
  if (max <= rule.min) return rule.min;
  const step = Math.max(1, rule.step);
  const held = Math.min(max, Math.max(rule.min, Math.trunc(asked)));
  return rule.min + Math.floor((held - rule.min) / step) * step;
}

/** Where the dial starts for a line of `size` (`default_for`): the size's own amount, else the group's default, under its ceiling. */
export function startTicks(rule: DoseRule, size: string | null | undefined): number {
  const own = sizeOf(rule, size);
  return holdFor(rule, size, own ? own.amount : rule.default);
}

/** `steps` steps up (or, negative, down) from `current`, stopping at the ends of the range (the size's, given one). */
export const stepTicks = (rule: DoseRule, current: number, steps: number, size?: string | null): number =>
  holdFor(rule, size, holdFor(rule, size, current) + steps * Math.max(1, rule.step));

/**
 * What is sold for a dose (`sold`): `asked` (what was dialled, held to the
 * size's range), else the size's starting amount; but an OPTIONAL dose nothing
 * was said about is not sold at all (`null`).
 */
export function soldTicks(rule: DoseRule, size: string | null | undefined, asked: number | null | undefined): number | null {
  if (asked == null) return rule.optional ? null : startTicks(rule, size);
  return holdFor(rule, size, asked);
}

/** The stops a line of `size` may jump to: those at or under the size's ceiling. */
export const stopsFor = (rule: DoseRule, size: string | null | undefined): DoseStop[] => {
  const max = maxTicks(rule, size);
  return (rule.stops ?? []).filter((s) => s.amount <= max);
};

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

const isArabic = (lang: string) => lang.toLowerCase().startsWith("ar");

/**
 * The rule's unit word in `lang` (`unit_in`): its Arabic word in Arabic where
 * the shop gave one, else its own word (every language), else none.
 */
export function unitIn(rule: Pick<DoseRule, "unit" | "unit_ar">, lang: string): string | null {
  const own = trimmed(rule.unit);
  return isArabic(lang) ? (trimmed(rule.unit_ar) ?? own) : own;
}

/** Ticks as a stop or an optional dose writes them (`format_short`): `fmtTicks` without a trailing ".0" ("1", "0.5"). */
export function fmtShort(ticks: number, decimals: number): string {
  const s = fmtTicks(ticks, decimals);
  return decimals === 1 && s.endsWith(".0") ? s.slice(0, -2) : s;
}

/** The stop `ticks` sits on, if the rule names one there (`stop_at`). */
export const stopAt = (rule: Pick<DoseRule, "stops">, ticks: number): DoseStop | undefined => (rule.stops ?? []).find((s) => s.amount === ticks);

/** A stop's name in `lang` (`stop_label`): its Arabic one in Arabic where it has one, else its own. */
export const stopLabel = (stop: Pick<DoseStop, "label" | "label_ar">, lang: string): string => {
  const ar = stop.label_ar?.trim();
  return isArabic(lang) && ar ? ar : stop.label.trim();
};

/**
 * How a plain dose is written after its option's name (`written`): the amount
 * with its unit and the size's standard, "9.5 g (standard 7.0 g)", "7.0 g
 * (standard)" at it, "0.0 g" for none.
 */
export function writtenText(rule: DoseRule, size: string | null | undefined, ticks: number, lang: string): string {
  const unit = unitIn(rule, lang);
  const amount = (t: number) => (unit ? `${fmtTicks(t, rule.decimals)} ${unit}` : fmtTicks(t, rule.decimals));
  if (ticks === 0) return amount(0);
  const word = isArabic(lang) ? "المعتاد" : "standard";
  const standard = startTicks(rule, size);
  return ticks === standard ? `${amount(ticks)} (${word})` : `${amount(ticks)} (${word} ${amount(standard)})`;
}

/**
 * A sold dose's whole name, as the sale records it (`line_name`), in `lang`
 * after the option's own name: a dose with named stops, or an optional one,
 * reads "Sugar: Mazboot (1 tsp)" on a stop and "Sugar: 1.5 tsp" off one;
 * every other dose "Coffee 9.5 g (standard 7.0 g)". An Arabic line reads the
 * unit's Arabic word where the rule has one ("سكر: مظبوط (1 معلقة)").
 */
export function lineName(optionName: string, rule: DoseRule, size: string | null | undefined, ticks: number, lang: string): string {
  if (!(rule.stops?.length ?? 0) && !rule.optional) return `${optionName} ${writtenText(rule, size, ticks, lang)}`;
  const unit = unitIn(rule, lang);
  const amount = unit ? `${fmtShort(ticks, rule.decimals)} ${unit}` : fmtShort(ticks, rule.decimals);
  const stop = stopAt(rule, ticks);
  return stop ? `${optionName}: ${stopLabel(stop, lang)} (${amount})` : `${optionName}: ${amount}`;
}

/** What a cart line carries of a dose (`SelectedAddon.dose`): enough to write it without the menu. */
export interface DialledDose {
  ticks: number;
  decimals: number;
  unit: string | null;
  /** The unit's Arabic word, read in the Arabic basket; left out when the rule has none (and on lines kept from before it). */
  unit_ar?: string;
  /** The dose was optional: its zero ("Sada") is a line too. */
  optional?: boolean;
  /** The stops its dial named, so the line reads "Sugar: Mazboot (1 tsp)". */
  stops?: DoseStop[];
  /**
   * The customer dialled it (a chip, the dial, + or −), zero included: the
   * order says so (`amount_asked`), so an optional dose's 0 is "Sada" and not
   * a dial left at its start. Left out when untouched, and on lines kept from
   * before the marker (the server reads those as an older app's).
   */
  asked?: true;
}

/**
 * Was a dose a cart line carries dialled by the customer, so that editing the
 * line opens its dial where it was left (and the order still says it was
 * asked for)? A line from this storefront says so (`asked`). One kept from
 * before the marker is read from its amount: dialled when it is not where the
 * dial starts for the line's size, since an untouched dial sells its start.
 */
export function wasDialled(dose: Pick<DialledDose, "ticks" | "asked">, rule: DoseRule | undefined, size: string | null | undefined): boolean {
  if (dose.asked) return true;
  return rule !== undefined && dose.ticks !== startTicks(rule, size);
}

/**
 * A dose as the basket shows it: a dose with named stops or an optional one
 * as the sale records it ("Sugar: Mazboot (1 tsp)", "Sugar: Sada (0 tsp)",
 * "Sugar: 1.5 tsp"), every other dose as it always read here ("Coffee
 * 17.5 g"). The unit is read in the reader's language (`unitIn`): "سكر:
 * مظبوط (1 معلقة)" where the rule names an Arabic word, else its own. A zero
 * that is not optional is no line at all, as the sale makes none (named
 * stops or not): only an optional dose's zero is one.
 */
export function cartDoseText(name: string, dose: DialledDose, lang: string): string | null {
  if (dose.ticks < 0 || (dose.ticks === 0 && !dose.optional)) return null;
  if (!dose.optional && !(dose.stops?.length ?? 0)) return doseText(name, dose.ticks, dose.decimals, unitIn(dose, lang));
  const rule: DoseRule = {
    min: 0,
    max: dose.ticks,
    step: 1,
    default: 0,
    by_size: [],
    unit: dose.unit,
    ...(dose.unit_ar ? { unit_ar: dose.unit_ar } : {}),
    decimals: dose.decimals,
    optional: dose.optional,
    stops: dose.stops,
  };
  return lineName(name, rule, null, dose.ticks, lang);
}
