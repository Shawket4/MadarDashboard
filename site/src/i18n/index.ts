/**
 * The copy's plumbing: a language's words (t), a page's title, description and name, a data
 * page's copy, and the feature areas in the order the site tells them. The words themselves
 * are en.ts and ar.ts (the hand-built pages) and pages/<key>.ts (the data pages).
 */
import { en } from "./en";
import { ar } from "./ar";
import type { Lang, PageKey } from "@/lib/pages";
import type { PageCopy, PageModule } from "@/types/page";

export { dirOf } from "@/lib/pages";
export type { Copy } from "./en";
export const copy = { en, ar } as const;
export const t = (lang: Lang) => copy[lang];

/** The data pages' copy (src/i18n/pages/<key>.ts), both languages each. */
const pageModules = import.meta.glob<PageModule>("./pages/*.ts", { eager: true });

/** A data page's copy in a language. The build stops, saying what is missing, without it. */
export function pageCopy(lang: Lang, key: PageKey): PageCopy {
  const found = pageModules[`./pages/${key}.ts`]?.[lang];
  if (!found) throw new Error(`Page "${key}" has no ${lang === "ar" ? "Arabic" : "English"} copy: export \`${lang}\` from src/i18n/pages/${key}.ts`);
  return found;
}

type Meta = { title: string; description: string };
/** A page's title and description: the hand-built pages' in `meta`, a data page's in its own copy. */
export function pageMeta(lang: Lang, key: PageKey | "notFound"): Meta {
  const meta = t(lang).meta as unknown as Record<string, Meta | string | undefined>;
  const own = meta[key];
  return typeof own === "object" ? own : pageCopy(lang, key as PageKey).meta;
}

/** A page's name in the header, the footer and the breadcrumbs. */
export function pageLabel(lang: Lang, key: PageKey): string {
  const c = t(lang);
  if (key === "home") return c.nav.homeLabel;
  if (key === "developers") return c.footer.developers;
  return (c.nav as unknown as Record<string, string | undefined>)[key] ?? pageCopy(lang, key).label;
}

/** The feature areas, in the order the site tells them: a café's day, then the rest. */
export const FEATURE_AREAS = ["till", "inventory", "counter", "floor", "ordering", "loyalty", "menu", "basira", "hq", "dawam", "setup"] as const;
export type AreaKey = (typeof FEATURE_AREAS)[number];
/** Which part of the day each group of areas serves (the groups' names: copy `features.groups`). */
const GROUPS = [
  { key: "opening", areas: ["till", "inventory"] },
  { key: "rush", areas: ["counter", "floor", "ordering", "loyalty"] },
  { key: "close", areas: ["menu", "basira", "hq"] },
  { key: "also", areas: ["dawam", "setup"] },
] as const satisfies readonly { key: string; areas: readonly AreaKey[] }[];

/** The areas by the part of the day they serve: the features page's jump nav and the phone menu's list. */
export function featureGroups(lang: Lang): { key: string; label: string; items: { id: AreaKey; label: string }[] }[] {
  const c = t(lang);
  return GROUPS.map((g) => ({ key: g.key, label: c.features.groups[g.key], items: g.areas.map((id) => ({ id, label: c.areas[id].kicker })) }));
}
