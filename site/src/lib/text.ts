/** Small text helpers the pages and the checks share. Pure, no imports. */

/** A counter in two digits: 01, 02 … */
export const pad2 = (n: number): string => String(n).padStart(2, "0");

/** A figure as the site writes them, in every language: Western digits, commas. */
export const fmtNumber = (n: number, decimals = 0): string =>
  new Intl.NumberFormat("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);

/** A heading's words. Words only: splitting letters would break how Arabic joins. */
export const words = (text: string): string[] => text.split(/\s+/).filter(Boolean);

/** The first sentence of a paragraph, in either language. */
export const firstSentence = (s: string): string => s.split(/(?<=[.؟?!])\s/)[0] ?? s;

/** A heading without its closing full stop or question mark (used as a link's words). */
export const stripEnd = (s: string): string => s.replace(/[.؟?]$/, "");

export type Part = { num: string } | { text: string };
/** "from 3,000 EGP" → words and figures apart, so figures are set in Plex Mono, left to right. */
export function splitFigures(s: string): Part[] {
  return s
    .split(/(\d[\d,.]*%?)/)
    .filter(Boolean)
    .map((p) => (/^\d/.test(p) ? { num: p } : { text: p }));
}

/**
 * The bare zeros in a line of text: a figure that is nothing but zeros ("0", "0.00"). In
 * IBM Plex Sans Arabic a 0 reads as ٥ (five), so Arabic prose says صفر or ولا, and a zero
 * that must be a figure sits in Plex Mono (.num). The zeros inside 3,000 or 60% are fine.
 */
export function bareZeros(text: string): string[] {
  return (text.match(/\d[\d,.:]*/g) ?? []).map((f) => f.replace(/[.,:]+$/, "")).filter((f) => /^[0.,:]+$/.test(f));
}

/** Fills {name} places in a line of copy; a name with no value is an error. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`fill: no value for {${name}} in "${template}"`);
    return value;
  });
}
