import { isAxiosError } from "axios";
import { z } from "zod";

import type { GroupAmount, ItemDoseInput } from "@/data/api/generated/models";
import { fmtNumber } from "@/lib/format";

import { STOP_MESSAGES, sameStops, stopIssues, stopsBody, stopsDraftOf, type StopDraft, type StopMessages } from "./dose-stops";

/**
 * The dose, as the dashboard edits it: a choice group whose one option is sold
 * in an amount the teller dials (a coffee dose in grams).
 *
 * The RULE is madar-shared's (`madar_catalog::dose`); the server stores what it
 * reads (MadarRust `src/menu/dose.rs`). This module is the editor's half and
 * nothing else: the form's shape, the checks the server makes
 * (`GroupAmount::validated`) said before the request, the exact bodies, and
 * how an amount reads. Nothing here talks to the API (dose.test.ts).
 */

/** The server's ceiling: a number a wheel can still be scrolled to. */
export const MAX_DOSE = 100_000;
export const MAX_UNIT_CHARS = 12;

/** How many decimal places the dose is sold in: grams, or half and tenth grams. */
export type DosePlaces = 0 | 1;

/** A stored rule, in the numbers a person reads (17.5), never in ticks. */
export type DoseRule = GroupAmount;

/** The rule as the group editor's form holds it. `null` (or NaN, from a number
 * field that could not read what was typed) is a number still missing. */
export interface DoseDraft {
  on: boolean;
  decimals: DosePlaces;
  min: number | null;
  max: number | null;
  step: number | null;
  default: number | null;
  unit: string;
  /** The unit's Arabic word ("معلقة"): Arabic receipts and the Arabic menu read it in place of `unit`. Empty = none. */
  unit_ar: string;
  /** Untouched means none: a line that says nothing about it sells no dose (not the default). */
  optional: boolean;
  /** The organisation's named stops on the dial (./dose-stops.ts). */
  stops: StopDraft[];
}

export const DOSE_OFF: DoseDraft = { on: false, decimals: 0, min: 0, max: null, step: 1, default: null, unit: "", unit_ar: "", optional: false, stops: [] };

export const amountPlaces = (rule: Pick<DoseRule, "decimals">): DosePlaces => (rule.decimals === 1 ? 1 : 0);

export const doseDraftOf = (rule: DoseRule | null | undefined): DoseDraft =>
  rule
    ? {
        on: true,
        decimals: amountPlaces(rule),
        min: rule.min ?? 0,
        max: rule.max,
        step: rule.step ?? 1,
        default: rule.default,
        unit: rule.unit ?? "",
        unit_ar: rule.unit_ar ?? "",
        optional: rule.optional ?? false,
        stops: stopsDraftOf(rule.stops),
      }
    : DOSE_OFF;

const isNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/** `n` has no more than `places` decimal places (17.5 at one place; float noise forgiven). */
const fits = (n: number, places: number): boolean => {
  const scaled = n * 10 ** places;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

export interface DoseMessages {
  required: string;
  whole: string;
  oneDecimal: string;
  minAtLeastZero: string;
  maxAtLeastMin: string;
  maxTooLarge: string;
  stepAboveZero: string;
  defaultInRange: string;
  unitTooLong: string;
  /** A swap group cannot be a dose (the server's 409 `DOSE_GROUP_SWAPS`). */
  swaps: string;
  /** The named stops' words; plain English when left out. */
  stops?: StopMessages;
}

/** What the schema says when a caller gives it no words (tests of other things). */
export const DOSE_MESSAGES: DoseMessages = {
  required: "Enter a number",
  whole: "Whole numbers only",
  oneDecimal: "One decimal place at most",
  minAtLeastZero: "0 or more",
  maxAtLeastMin: "Must be at least the least",
  maxTooLarge: "Too large",
  stepAboveZero: "Must be above 0",
  defaultInRange: "Must be inside the range",
  unitTooLong: "12 characters at most",
  swaps: "A group that swaps an ingredient cannot be sold as an amount",
};

const numberOrNull = z.custom<number | null>((v) => v === null || typeof v === "number");

const stopRow = z.object({ label: z.string(), label_ar: z.string(), amount: numberOrNull });

/**
 * The rule's form. Off, it asks nothing. On, it holds what the server holds:
 * every number present and with no more places than `decimals`, least ≥ 0,
 * most ≥ least, step above 0, the start inside the range, short unit words
 * (the Arabic one too).
 */
export const makeDoseSchema = (m: DoseMessages) =>
  z
    .object({
      on: z.boolean(),
      decimals: z.union([z.literal(0), z.literal(1)]),
      min: numberOrNull,
      max: numberOrNull,
      step: numberOrNull,
      default: numberOrNull,
      unit: z.string(),
      unit_ar: z.string().default(""),
      optional: z.boolean().default(false),
      stops: z.array(stopRow).default([]),
    })
    .superRefine((v, ctx) => {
      if (!v.on) return;
      const bad = (field: keyof DoseDraft, message: string) => ctx.addIssue({ code: "custom", path: [field], message });
      const fields = ["min", "max", "step", "default"] as const;
      let whole = true;
      for (const f of fields) {
        const n = v[f];
        if (!isNum(n)) {
          bad(f, m.required);
          whole = false;
        } else if (!fits(n, v.decimals)) {
          bad(f, v.decimals === 0 ? m.whole : m.oneDecimal);
          whole = false;
        }
      }
      if ([...v.unit.trim()].length > MAX_UNIT_CHARS) bad("unit", m.unitTooLong);
      if ([...v.unit_ar.trim()].length > MAX_UNIT_CHARS) bad("unit_ar", m.unitTooLong);
      if (!whole) return;
      const [min, max, step, start] = fields.map((f) => v[f] as number);
      if (min < 0) return bad("min", m.minAtLeastZero);
      if (max < min) return bad("max", m.maxAtLeastMin);
      if (max > MAX_DOSE) return bad("max", m.maxTooLarge);
      if (step <= 0) return bad("step", m.stepAboveZero);
      if (start < min || start > max) bad("default", m.defaultInRange);
      // The stops, against the rule being saved (the server checks them so too).
      const rule = { min, max, step, decimals: v.decimals };
      for (const issue of stopIssues(rule, v.stops, m.stops ?? STOP_MESSAGES, (n) => fmtAmount(n, v.decimals))) {
        const path = issue.index === null ? ["stops"] : ["stops", issue.index, issue.field as string];
        ctx.addIssue({ code: "custom", path, message: issue.message });
      }
    });

/**
 * The `PUT /modifier-groups/{gid}/amount` body of a VALID draft. To a server
 * that knows named stops (`named`, ./dose-section.tsx `useDoseServer`),
 * `unit_ar`, `optional` and `stops` are always sent: this editor holds them
 * (`unit_ar: ""` and `stops: []` clear what is stored), where an older editor
 * leaves them out and they are kept. To a server from before them they are
 * left out: it would drop them and still answer 200.
 */
export const doseBody = (d: DoseDraft, named = true): DoseRule => {
  const unit = d.unit.trim();
  return {
    min: d.min as number,
    max: d.max as number,
    step: d.step as number,
    default: d.default as number,
    decimals: d.decimals,
    ...(unit ? { unit } : {}),
    ...(named ? { unit_ar: d.unit_ar.trim(), optional: d.optional, stops: stopsBody(d.stops) } : {}),
  };
};

/**
 * Does this server know named stops, the optional dose and the unit's Arabic
 * word? A stored rule says so by answering `stops` (this server always does,
 * an older one never). Without one, `presets` is how `GET /dose-presets`
 * went: answered (yes), refused with 404 (an older server: no), any other
 * refusal (a server that has the route: yes), or not in yet (not yet: no).
 */
export const knowsNamedStops = (
  stored: DoseRule | null | undefined,
  presets: { status: "pending" | "success" | "error"; error?: unknown },
): boolean => {
  if (stored) return stored.stops !== undefined;
  if (presets.status === "success") return true;
  if (presets.status === "error") return !(isAxiosError(presets.error) && presets.error.response?.status === 404);
  return false;
};

/** Two rules that say the same thing (a stored one may leave out what defaults; a server from before named stops or the Arabic unit sends none of them). */
export const sameRule = (a: DoseRule, b: DoseRule): boolean =>
  (a.min ?? 0) === (b.min ?? 0) &&
  a.max === b.max &&
  (a.step ?? 1) === (b.step ?? 1) &&
  a.default === b.default &&
  amountPlaces(a) === amountPlaces(b) &&
  (a.unit ?? "") === (b.unit ?? "") &&
  (a.unit_ar ?? "").trim() === (b.unit_ar ?? "").trim() &&
  (a.optional ?? false) === (b.optional ?? false) &&
  sameStops(a.stops, b.stops);

/** An amount for reading, as the rule's precision says: "18" at whole numbers; "17.5" and "18.0" at one decimal. */
export const fmtAmount = (n: number, places: number): string => fmtNumber(n, { minimumFractionDigits: places, maximumFractionDigits: places });

/** "0–20 g": the rule's range and its unit word, for the quiet label on a dose group. */
export const doseRange = (rule: DoseRule): string => {
  const places = amountPlaces(rule);
  const range = `${fmtAmount(rule.min ?? 0, places)}–${fmtAmount(rule.max, places)}`;
  const unit = rule.unit?.trim();
  return unit ? `${range} ${unit}` : range;
};

/**
 * A dose sells ONE option (the rule's `option_of`: the first live one). With
 * none there is nothing to sell or deduct; with more, only the first is sold.
 */
export const doseOptionState = (options: { is_active: boolean }[]): "none" | "one" | "many" => {
  const live = options.filter((o) => o.is_active).length;
  return live === 0 ? "none" : live === 1 ? "one" : "many";
};

// ── Where the dial starts, and how far it goes, for each size of an item ─────

export interface SizeAmount {
  label: string;
  /** `null` = the size starts at the group's default. */
  amount: number | null;
  /** The most the size may be dialled to; `null` (or left out) = the group's max. */
  most?: number | null;
}

export interface BySizeMessages {
  required: string;
  whole: string;
  oneDecimal: string;
  range: string;
  /** A size starts (at its own amount, else the group's default) above its own most. */
  startAboveMost: string;
}

/**
 * One row per size (an array, since a size's label may hold a dot a form path
 * would split on). What the server checks, said first: a start and a most are
 * each inside the rule's range with no more places than the rule, and a size
 * never starts (at its own amount, else the group's default) above its most.
 */
export const makeBySizeSchema = (rule: DoseRule, m: BySizeMessages) => {
  const places = amountPlaces(rule);
  const row = z.object({ label: z.string(), amount: numberOrNull, most: numberOrNull.optional() });
  return z.object({ sizes: z.array(row) }).superRefine((v, ctx) => {
    v.sizes.forEach((s, i) => {
      const bad = (field: "amount" | "most", message: string) => ctx.addIssue({ code: "custom", path: ["sizes", i, field], message });
      /** Says what is wrong with one number; true when it holds. */
      const holds = (field: "amount" | "most", n: number): boolean => {
        if (!isNum(n)) bad(field, m.required);
        else if (n < (rule.min ?? 0) || n > rule.max) bad(field, m.range);
        else if (!fits(n, places)) bad(field, places === 0 ? m.whole : m.oneDecimal);
        else return true;
        return false;
      };
      const most = s.most ?? null;
      const startOk = s.amount === null || holds("amount", s.amount);
      const mostOk = most === null || holds("most", most);
      if (most === null || !startOk || !mostOk) return;
      // On the start when the size has one of its own; else the most is what is too low.
      if ((s.amount ?? rule.default) > most) bad(s.amount === null ? "most" : "amount", m.startAboveMost);
    });
  });
};

const numbersBy = (sizes: SizeAmount[], pick: (s: SizeAmount) => number | null | undefined): Record<string, number> =>
  Object.fromEntries(
    sizes.flatMap((s) => {
      const n = pick(s);
      return isNum(n) ? [[s.label, n] as const] : [];
    }),
  );

/**
 * The `PUT /menu-items/{id}/doses/{gid}` body: only the sizes that have a
 * value. `max_by_size` is always sent (empty clears the stored ceilings): left
 * out, the server would keep them.
 */
export const bySizeBody = (sizes: SizeAmount[]): ItemDoseInput => ({
  by_size: numbersBy(sizes, (s) => s.amount),
  max_by_size: numbersBy(sizes, (s) => s.most),
});
