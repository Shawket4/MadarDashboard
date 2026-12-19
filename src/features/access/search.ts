/**
 * Search for the permission screens: a pure matcher, Arabic-insensitive.
 * Every word of the query must match somewhere in the permission's text
 * (labels, hints, group names in both languages, and the key).
 */
import type { CapabilityMeta } from "@/generated/capabilities";

const TASHKEEL_TATWEEL = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

/** Lower-case, strip tashkeel + tatweel, fold alef/ta-marbuta/alef-maqsura, digits to Latin. */
export function foldText(s: string): string {
  return s
    .normalize("NFKC")
    .replace(TASHKEEL_TATWEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .toLowerCase();
}

/** The words of a query, folded; empty when there is nothing to search for. */
export function queryWords(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean);
}

/** True when every word of `query` appears in `haystack` (folded). An empty query matches. */
export function matchesWords(haystack: readonly (string | null | undefined)[], query: string): boolean {
  const words = queryWords(query);
  if (words.length === 0) return true;
  const text = foldText(haystack.filter(Boolean).join(" \n "));
  return words.every((w) => text.includes(w));
}

export function capabilityMatches(
  meta: Pick<CapabilityMeta, "key" | "en" | "ar" | "hintEn" | "hintAr">,
  group: { en: string; ar: string } | undefined,
  query: string,
): boolean {
  return matchesWords([meta.en, meta.ar, meta.hintEn, meta.hintAr, group?.en, group?.ar, meta.key], query);
}
