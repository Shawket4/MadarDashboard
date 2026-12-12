import type { DoseStop, GroupAmount } from "@/data/api/generated/models";

/**
 * Named stops on a dose dial ("Mazboot", 1 tsp), as the dashboard edits them,
 * at any of the three levels the server resolves (a drink's own, else a
 * branch's, else the group's: MadarRust `src/menu/dose.rs`).
 *
 * The check is madar-shared's (`madar_catalog::dose::fits` and
 * `stops_problem`), said before the request so the manager sees it beside the
 * row; the server makes it again (400 `DOSE_STOP_INVALID`). Amounts here are
 * in the dial's real units (17.5), as the API speaks, and are counted in
 * ticks (amount × 10^decimals) so "on the step" is exact. Nothing here talks
 * to the API (dose-stops.test.ts).
 */

/** The most stops one dial may name (`MOST_STOPS`). */
export const MOST_STOPS = 12;
/** The longest a stop's name may be, in characters (`LONGEST_STOP_LABEL`). */
export const LONGEST_STOP_LABEL = 40;

/** One stop as its editor row holds it. `amount: null` (or NaN) is a number still missing. */
export interface StopDraft {
  label: string;
  label_ar: string;
  amount: number | null;
}

/** The numbers of a dial a stop is checked against (a stored rule, or the group editor's draft). */
export type DialRule = Pick<GroupAmount, "min" | "max" | "step" | "decimals">;

const places = (rule: Pick<DialRule, "decimals">): number => (rule.decimals === 1 ? 1 : 0);

/** `n` in ticks when it has no more decimal places than `decimals` (the server's `exact_ticks`), else null. */
export function exactTicks(decimals: number, n: number): number | null {
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  const scale = 10 ** (decimals === 1 ? 1 : 0);
  const ticks = Math.round(n * scale);
  return Math.abs(ticks / scale - n) < 1e-9 ? ticks : null;
}

/** Why `amount` cannot be a stop on `rule`: outside the range, or off the step. `null` when it fits (`fits`). */
export function stopMisfit(rule: DialRule, amount: number): "range" | "step" | null {
  const d = places(rule);
  const min = exactTicks(d, rule.min ?? 0) ?? 0;
  const max = exactTicks(d, rule.max) ?? 0;
  const step = Math.max(1, exactTicks(d, rule.step ?? 1) ?? 1);
  if (!Number.isFinite(amount) || amount < (rule.min ?? 0) - 1e-9 || amount > rule.max + 1e-9) return "range";
  const t = exactTicks(d, amount);
  if (t === null) return "step";
  if (t < min || t > max) return "range";
  return (t - min) % step === 0 ? null : "step";
}

/** Is `amount` a place the dial can rest on: inside the range and on the step counted from `min`? */
export const stopFits = (rule: DialRule, amount: number): boolean => stopMisfit(rule, amount) === null;

/** A stored list as editor rows. */
export const stopsDraftOf = (stops: DoseStop[] | null | undefined): StopDraft[] =>
  (stops ?? []).map((s) => ({ label: s.label, label_ar: s.label_ar ?? "", amount: s.amount }));

/** A blank row, added by "Add a stop". */
export const BLANK_STOP: StopDraft = { label: "", label_ar: "", amount: null };

/**
 * The list a VALID set of rows saves, as the server stores it: names trimmed,
 * an Arabic name left out when blank, least first.
 */
export const stopsBody = (rows: StopDraft[]): DoseStop[] =>
  rows
    .map((r) => {
      const ar = r.label_ar.trim();
      return { label: r.label.trim(), ...(ar ? { label_ar: ar } : {}), amount: r.amount as number };
    })
    .sort((a, b) => a.amount - b.amount);

/** Two lists that say the same thing (order, a missing Arabic name and outer spaces aside). */
export const sameStops = (a: DoseStop[] | null | undefined, b: DoseStop[] | null | undefined): boolean => {
  const norm = (l: DoseStop[] | null | undefined) =>
    JSON.stringify(stopsBody(stopsDraftOf(l)).map((s) => [s.label, s.label_ar ?? "", s.amount]));
  return norm(a) === norm(b);
};

export interface StopMessages {
  required: string;
  name: string;
  tooLong: string;
  /** The amount is outside the dial's range: "Must be between 0 and 4." */
  range: (min: string, max: string) => string;
  /** The amount is off the dial's step: "Must be on the dial's step of 0.5." */
  step: (step: string) => string;
  duplicate: string;
  tooMany: string;
}

/** What the checks say when a caller gives them no words (tests of other things). */
export const STOP_MESSAGES: StopMessages = {
  required: "Enter a number.",
  name: "Each stop needs a name.",
  tooLong: "40 characters at most.",
  range: (min, max) => `Must be between ${min} and ${max}.`,
  step: (step) => `Must be on the dial's step of ${step}.`,
  duplicate: "Another stop is on this amount.",
  tooMany: "A dial has at most 12 named stops.",
};

/** One problem with a list of stops: a row's field, or (`index: null`) the list as a whole. */
export interface StopIssue {
  index: number | null;
  field: "label" | "label_ar" | "amount" | null;
  message: string;
}

/**
 * Everything the server would refuse in `rows` on `rule` (`stops_problem`),
 * each beside the field it is about: an unnamed stop, a name over 40
 * characters (the Arabic one too), a missing amount, one outside the range or
 * off the step, a second stop on an amount, more than 12. An empty list is
 * fine: a dial with no names. `fmt` writes a number of the rule for a message.
 */
export function stopIssues(rule: DialRule, rows: StopDraft[], m: StopMessages, fmt: (n: number) => string): StopIssue[] {
  const out: StopIssue[] = [];
  if (rows.length > MOST_STOPS) out.push({ index: null, field: null, message: m.tooMany });
  const long = (s: string) => [...s.trim()].length > LONGEST_STOP_LABEL;
  const seen = new Set<number>();
  rows.forEach((r, index) => {
    if (!r.label.trim()) out.push({ index, field: "label", message: m.name });
    else if (long(r.label)) out.push({ index, field: "label", message: m.tooLong });
    if (long(r.label_ar)) out.push({ index, field: "label_ar", message: m.tooLong });
    const n = r.amount;
    if (n === null || !Number.isFinite(n)) {
      out.push({ index, field: "amount", message: m.required });
      return;
    }
    const misfit = stopMisfit(rule, n);
    if (misfit === "range") out.push({ index, field: "amount", message: m.range(fmt(rule.min ?? 0), fmt(rule.max)) });
    else if (misfit === "step") out.push({ index, field: "amount", message: m.step(fmt(rule.step ?? 1)) });
    else {
      const t = exactTicks(places(rule), n) as number;
      if (seen.has(t)) out.push({ index, field: "amount", message: m.duplicate });
      seen.add(t);
    }
  });
  return out;
}

/** "Mazboot 1 tsp · Ziyada 2 tsp": a list read in one line, in `lang` (the Arabic name in Arabic where there is one). */
export const stopsLine = (stops: DoseStop[], lang: string, amount: (n: number) => string): string =>
  stops.map((s) => `${stopName(s, lang)} ${amount(s.amount)}`).join(" · ");

/** A stop's name in `lang` (`stop_label`): its Arabic one in Arabic where it has one, else its own. */
export const stopName = (s: Pick<DoseStop, "label" | "label_ar">, lang: string): string => {
  const ar = s.label_ar?.trim();
  return lang.toLowerCase().startsWith("ar") && ar ? ar : s.label.trim();
};
