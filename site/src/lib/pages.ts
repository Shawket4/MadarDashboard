/**
 * The page registry: every page of the site, in the site's order, and everything that
 * follows from it. Routing (pageHref), the header's and the footer's links, hreflang, the
 * sitemap and its alternates, breadcrumbs, the agent files, the offline archive and the
 * checks (`npm run verify`, `npm run walk`) all read this one list.
 *
 * Add a page with `npm run new:page -- <key>` (scripts/new-page.mjs): it adds the entry
 * here, the copy (src/i18n/pages/<key>.ts, both languages) and the page file. The build
 * fails, saying which, if a page here has no file or no copy in one of its languages.
 *
 * Plain TypeScript, so the build's own scripts (astro.config.mjs, scripts/*.mjs) read it
 * too. Its one import is the Free plan's switch (lib/flags.ts): a page marked `only: "free"`
 * exists only while Free is shown. Build-time only, like the switch. Unit-tested.
 */
import { SHOW_FREE } from "./flags.ts";

export type Lang = "en" | "ar";
export const LANGS: readonly Lang[] = ["en", "ar"];
/** The language x-default points at. */
export const DEFAULT_LANG: Lang = "en";

export interface PageDef {
  key: string;
  /** The folder under the language: "pricing/" is /en/pricing/; "" is the home page. */
  path: string;
  /** The language goes last: /free/en/, not /en/free/ (the Free campaign page). */
  langLast?: boolean;
  /** Written in these languages only (default: both). */
  langs?: readonly Lang[];
  /** Among the header's links. */
  nav?: boolean;
  /** Among the footer's Product links. */
  footer?: boolean;
  /** Rendered from its copy alone (src/i18n/pages/<key>.ts) by kit/Page.astro. */
  data?: boolean;
  /** The page exists only while this is on the site: "free", the Free plan (lib/flags.ts). */
  only?: "free";
}
/** A page's entry (typed, and its key kept as a literal). */
export const definePage = <const P extends PageDef>(page: P) => page;

export const PAGES = [
  definePage({ key: "home", path: "" }),
  definePage({ key: "features", path: "features/", nav: true, footer: true }),
  definePage({ key: "pricing", path: "pricing/", nav: true, footer: true }),
  definePage({ key: "free", path: "free/", langLast: true, nav: true, footer: true, only: "free" }),
  definePage({ key: "faq", path: "faq/", nav: true, footer: true }),
  definePage({ key: "about", path: "about/", nav: true, footer: true }),
  definePage({ key: "contact", path: "contact/", footer: true }),
  definePage({ key: "developers", path: "developers/", langs: ["en"], footer: true }),
  definePage({ key: "rewards", path: "rewards/", footer: true, data: true }),
  // new pages above this line (scripts/new-page.mjs)
] as const;

export type PageKey = (typeof PAGES)[number]["key"];
export type Page = PageDef & { key: PageKey };
/** Every page defined, each entry seen with all its options. */
const DEFINED: readonly Page[] = PAGES;
/** The pages this build has: all of them, less the Free page while Free is hidden. */
const ALL: readonly Page[] = DEFINED.filter((p) => p.only !== "free" || SHOW_FREE);

/** Whether a page is on the site in this build. */
export const isLive = (key: PageKey): boolean => ALL.some((p) => p.key === key);

/** A page's entry by key. */
export function pageOf(key: PageKey): Page {
  const page = DEFINED.find((p) => p.key === key);
  if (!page) throw new Error(`no page "${key}" in src/lib/pages.ts`);
  return page;
}

/** The languages a page is written in. */
export const langsOf = (key: PageKey): readonly Lang[] => pageOf(key).langs ?? LANGS;

/** Written in English only: its language switch leads to the Arabic home. */
export const isEnglishOnly = (key: PageKey | "notFound"): boolean => key !== "notFound" && !langsOf(key).includes("ar");

export const otherLang = (lang: Lang): Lang => (lang === "en" ? "ar" : "en");
export const dirOf = (lang: Lang): "rtl" | "ltr" => (lang === "ar" ? "rtl" : "ltr");

/** Site-relative address of a page in a language: /ar/pricing/, /free/ar/, /en/features/#loyalty. */
export function pageHref(lang: Lang, key: PageKey, hash = ""): string {
  const page = pageOf(key);
  const base = page.langLast ? `/${page.path}${lang}/` : `/${lang}/${page.path}`;
  return hash ? `${base}#${hash}` : base;
}

/** The language switch's target: this page in the other language, or that language's home. */
export function switchHref(lang: Lang, page: PageKey | "notFound"): string {
  const other = otherLang(lang);
  return page === "notFound" || !langsOf(page).includes(other) ? pageHref(other, "home") : pageHref(other, page);
}

/** A page's hreflang set: each language it is written in, then x-default (English). */
export function alternates(key: PageKey): { hreflang: Lang | "x-default"; href: string }[] {
  const langs = langsOf(key);
  const fallback = langs.includes(DEFAULT_LANG) ? DEFAULT_LANG : langs[0]!;
  return [...langs.map((lang) => ({ hreflang: lang, href: pageHref(lang, key) })), { hreflang: "x-default" as const, href: pageHref(fallback, key) }];
}

/** Every page address the build makes, in the site's order. */
export const PAGE_URLS: { key: PageKey; lang: Lang; href: string }[] = ALL.flatMap((p) =>
  (p.langs ?? LANGS).map((lang) => ({ key: p.key, lang, href: pageHref(lang, p.key) })),
);

/** The site's top-level folders: the languages, and each language-last page's own. */
export const TOP_FOLDERS: string[] = [...LANGS, ...ALL.filter((p) => p.langLast).map((p) => p.path.replace(/\/$/, ""))];

/** Where a page's file is, under src/. */
export const pageFile = (page: PageDef): string =>
  page.langLast ? `pages/${page.path}[lang].astro` : `pages/[lang]/${page.path ? page.path.replace(/\/$/, "") : "index"}.astro`;

/** The header's pages and the footer's, in the registry's order. */
export const navPages = (): Page[] => ALL.filter((p) => p.nav);
export const footerPages = (): Page[] => ALL.filter((p) => p.footer);
