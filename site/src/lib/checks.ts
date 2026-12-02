/**
 * The build's own checks on its pages (scripts/verify.mjs runs them over dist/): each takes
 * a parsed page (a standard DOM Document) and returns what is wrong, in words, or nothing.
 * A build fails on a broken internal link, a missing hreflang pair, an inline script, an
 * image without alt, a missing share card, a bare 0 in Arabic text, a trusted-by shop whose
 * logo is missing. Pure: no files, no network; unit-tested against small pages.
 */
import { bareZeros } from "./text.ts";

type Doc = Document;
const attr = (el: Element, name: string) => el.getAttribute(name) ?? "";
const all = (doc: Doc | Element, selector: string) => Array.from(doc.querySelectorAll(selector));
const hidden = (el: Element) => el.closest('[aria-hidden="true"]') !== null;

/** Executable inline script: the CSP (script-src 'self') blocks it. JSON-LD is data, and stays. */
export function inlineScripts(doc: Doc): string[] {
  const out = all(doc, "script:not([src])").filter((s) => attr(s, "type") !== "application/ld+json").map(() => "an inline <script>");
  for (const el of all(doc, "*")) {
    for (const a of Array.from(el.attributes)) if (/^on[a-z]+$/.test(a.name)) out.push(`an ${a.name} attribute on <${el.tagName.toLowerCase()}>`);
  }
  return out;
}

/** An <img> with no alt attribute (alt="" is right for decoration). */
export const missingAlt = (doc: Doc): string[] => all(doc, "img:not([alt])").map((img) => `<img> without alt: ${attr(img, "src")}`);

export interface SiteIndex {
  /** Every address that answers: pages by folder ("/en/"), files by path. */
  paths: Set<string>;
  /** The ids on each page, by the page's address. */
  ids: Map<string, Set<string>>;
}
/** What the site has: its pages (with their ids) and its other files. */
export function siteIndex(pages: ReadonlyMap<string, Doc>, files: Iterable<string>): SiteIndex {
  const ids = new Map<string, Set<string>>();
  for (const [url, doc] of pages) ids.set(url, new Set(all(doc, "[id]").map((el) => el.id)));
  return { paths: new Set([...pages.keys(), ...files]), ids };
}

/** Links to this site that lead nowhere: a missing page or file, a missing #anchor, a folder without its slash. */
export function brokenLinks(pageUrl: string, doc: Doc, site: SiteIndex, origin = ""): string[] {
  const out: string[] = [];
  for (const a of all(doc, "a[href]")) {
    const href = attr(a, "href");
    let local = href;
    if (origin && href.startsWith(`${origin}/`)) local = href.slice(origin.length);
    else if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//")) continue;
    const [path = "", hash] = local.split("#");
    const target = path.split("?")[0] ?? "";
    if (target === "") {
      if (hash && !site.ids.get(pageUrl)?.has(decodeURIComponent(hash)) && !doc.getElementById(decodeURIComponent(hash))) out.push(`broken anchor ${href}`);
      continue;
    }
    if (!target.startsWith("/")) {
      out.push(`relative link ${href}`);
      continue;
    }
    if (!site.paths.has(target)) {
      out.push(site.paths.has(`${target}/`) ? `link without its trailing slash ${href}` : `broken link ${href}`);
      continue;
    }
    if (hash && site.ids.has(target) && !site.ids.get(target)!.has(decodeURIComponent(hash))) out.push(`broken anchor ${href}`);
  }
  return out;
}

export interface Alternate {
  hreflang: string;
  href: string;
}
const alternatesOf = (doc: Doc): Alternate[] => all(doc, 'link[rel="alternate"][hreflang]').map((l) => ({ hreflang: attr(l, "hreflang"), href: attr(l, "href") }));

/** The page's hreflang set and canonical against what the registry says (absolute addresses). */
export function hreflangProblems(doc: Doc, expected: readonly Alternate[], canonical: string): string[] {
  const out: string[] = [];
  const have = alternatesOf(doc);
  for (const want of expected) {
    const got = have.find((h) => h.hreflang === want.hreflang);
    if (!got) out.push(`hreflang ${want.hreflang} is missing`);
    else if (got.href !== want.href) out.push(`hreflang ${want.hreflang} is ${got.href}, not ${want.href}`);
  }
  for (const h of have) if (!expected.some((w) => w.hreflang === h.hreflang)) out.push(`hreflang ${h.hreflang} is not expected`);
  const link = doc.querySelector('link[rel="canonical"]');
  const got = link ? attr(link, "href") : "";
  if (got !== canonical) out.push(got ? `canonical is ${got}, not ${canonical}` : "no canonical");
  return out;
}

/** Every alternate a page names is a page, and names it back. */
export function pairProblems(pages: ReadonlyMap<string, Doc>, origin: string): string[] {
  const out: string[] = [];
  const local = (href: string) => (href.startsWith(origin) ? href.slice(origin.length) : href);
  for (const [url, doc] of pages) {
    const lang = attr(doc.documentElement, "lang");
    for (const alt of alternatesOf(doc)) {
      const other = local(alt.href);
      if (alt.hreflang === "x-default" || other === url) continue;
      const there = pages.get(other);
      if (!there) out.push(`${url} names ${other} as an alternate, which is not a page`);
      else if (!alternatesOf(there).some((b) => b.hreflang === lang && local(b.href) === url)) out.push(`${other} does not list ${url} as its ${lang} alternate`);
    }
  }
  return out;
}

/** The share card: its tags, and an image that is in the build. */
export function shareProblems(doc: Doc, files: ReadonlySet<string>, origin: string): string[] {
  const out: string[] = [];
  const meta = (key: string, by = "property") => attr(doc.querySelector(`meta[${by}="${key}"]`) ?? doc.createElement("meta"), "content");
  if (!meta("og:title")) out.push("no og:title");
  if (!meta("og:description")) out.push("no og:description");
  const image = meta("og:image");
  if (!image) out.push("no og:image");
  else if (!image.startsWith(`${origin}/`)) out.push(`og:image is not an absolute address on the site: ${image}`);
  else if (!files.has(image.slice(origin.length))) out.push(`og:image ${image.slice(origin.length)} is not in the build`);
  if (!meta("twitter:card", "name")) out.push("no twitter:card");
  return out;
}

/** The document's language and direction, its title and its description. */
export function headProblems(doc: Doc, lang: string): string[] {
  const out: string[] = [];
  const root = doc.documentElement;
  const dir = lang === "ar" ? "rtl" : "ltr";
  if (attr(root, "lang") !== lang) out.push(`lang is ${attr(root, "lang")}, not ${lang}`);
  if (attr(root, "dir") !== dir) out.push(`dir is ${attr(root, "dir")}, not ${dir}`);
  if (!doc.querySelector("title")?.textContent?.trim()) out.push("no <title>");
  if (!attr(doc.querySelector('meta[name="description"]') ?? doc.createElement("meta"), "content").trim()) out.push("no description");
  return out;
}

/** One <h1>, and no level skipped on the way down (what is aria-hidden is not counted). */
export function headingProblems(doc: Doc): string[] {
  const out: string[] = [];
  const heads = all(doc, "h1, h2, h3, h4, h5, h6").filter((h) => !hidden(h));
  const h1 = heads.filter((h) => h.tagName === "H1").length;
  if (h1 !== 1) out.push(`${h1} <h1>`);
  let prev = 0;
  for (const h of heads) {
    const level = Number(h.tagName[1]);
    if (prev && level > prev + 1) out.push(`heading level skipped: h${prev} → h${level} (${(h.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40)})`);
    prev = level;
  }
  return out;
}

/** What a screen reader or a keyboard would trip on. */
export function ariaProblems(doc: Doc): string[] {
  const out: string[] = [];
  const name = (el: Element) => (attr(el, "aria-label") || (el.textContent ?? "").replace(/\s+/g, " ").trim() || all(el, "img[alt]").map((i) => attr(i, "alt")).join("") || attr(el, "title")).trim();
  for (const a of all(doc, "a[href]")) {
    if (!name(a)) out.push(`a link with no name → ${attr(a, "href")}`);
    if (attr(a, "target") === "_blank" && !/\bnoopener\b/.test(attr(a, "rel"))) out.push(`target=_blank without rel=noopener → ${attr(a, "href")}`);
  }
  for (const b of all(doc, "button")) if (!name(b)) out.push("a button with no name");
  const seen = new Map<string, number>();
  for (const el of all(doc, "[id]")) seen.set(el.id, (seen.get(el.id) ?? 0) + 1);
  for (const [id, n] of seen) if (n > 1) out.push(`id "${id}" is used ${n} times`);
  for (const ref of ["aria-labelledby", "aria-controls", "aria-describedby"]) {
    for (const el of all(doc, `[${ref}]`)) for (const id of attr(el, ref).split(/\s+/).filter(Boolean)) if (!doc.getElementById(id)) out.push(`${ref}="${id}" names nothing`);
  }
  for (const box of all(doc, '[aria-hidden="true"]')) {
    const focusable = all(box, "a[href], button, input, select, textarea, summary, [tabindex]").find((el) => attr(el, "tabindex") !== "-1" && !el.hasAttribute("disabled") && !el.closest("[inert]"));
    if (focusable) out.push(`aria-hidden hides something focusable: <${focusable.tagName.toLowerCase()}>`);
  }
  return out;
}

/**
 * A bare 0 in Arabic text outside a figure: IBM Plex Sans Arabic draws it like ٥ (five), so
 * prose says صفر or ولا and a figure sits in Plex Mono (.num, or code).
 */
export function zeroProblems(doc: Doc): string[] {
  const out: string[] = [];
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        const text = child.textContent ?? "";
        const el = child.parentElement;
        if (!el || !bareZeros(text).length) continue;
        if (attr(el.closest("[lang]") ?? doc.documentElement, "lang") !== "ar") continue;
        if (el.closest(".num, code, pre, script, style, svg, template")) continue;
        out.push(`a bare 0 outside .num: "${text.replace(/\s+/g, " ").trim().slice(0, 60)}"`);
      } else if (child.nodeType === 1) walk(child);
    }
  };
  if (doc.body) walk(doc.body);
  return out;
}

export interface TrustedShop {
  slug: string;
  name: string;
  href: string;
  /** Whether it has a logo (else its name is set in type). */
  logo: boolean;
}
/** The home page's hero carries every trusted shop, in order: its logo (in the build, named in its alt) or its name, and its link. */
export function trustedProblems(doc: Doc, shops: readonly TrustedShop[], files: ReadonlySet<string>): string[] {
  const list = doc.querySelector("main > section [data-trusted], main > :first-child [data-trusted]");
  const first = doc.querySelector("main > section, main > :first-child");
  if (!list || !first?.contains(list)) return ["no trusted-by list in the page's first section"];
  const items = all(list, "[data-shop]");
  const got = items.map((i) => attr(i, "data-shop"));
  const want = shops.map((s) => s.slug);
  if (got.join() !== want.join()) return [`trusted-by shows ${got.join(", ") || "nothing"}, not ${want.join(", ")}`];
  const out: string[] = [];
  shops.forEach((shop, i) => {
    const item = items[i]!;
    const link = item.querySelector("a[href]");
    if (link && attr(link, "href") !== shop.href) out.push(`${shop.slug}: links to ${attr(link, "href")}, not ${shop.href}`);
    const img = item.querySelector("img");
    if (shop.logo) {
      if (!img) return void out.push(`${shop.slug}: its logo is missing`);
      const src = attr(img, "src").split("?")[0]!;
      if (!files.has(src)) out.push(`${shop.slug}: its image ${src} is not in the build`);
      if (!attr(img, "alt").includes(shop.name)) out.push(`${shop.slug}: its logo's alt is "${attr(img, "alt")}", not its name`);
    }
    // A logo names its shop in its alt; a shop with no logo is its name set in type.
    const named = (item.textContent ?? "").includes(shop.name) || (img !== null && attr(img, "alt").includes(shop.name));
    if (!named) out.push(`${shop.slug}: its name is not on the page`);
  });
  // The row scrolls for ever, so it is drawn several times. A repeat is decoration: hidden
  // from assistive technology, nothing in it to focus or to read, and the same row.
  const track = list.closest("[data-trusted-track]") ?? list.parentElement;
  for (const repeat of track ? all(track, "[data-trusted-repeat]") : []) {
    if (attr(repeat, "aria-hidden") !== "true") out.push("trusted-by: a repeat of the row is not aria-hidden");
    if (repeat.querySelector("a[href], button, [tabindex]")) out.push("trusted-by: a repeat of the row holds a link");
    if (all(repeat, "img").some((i) => attr(i, "alt") !== "")) out.push("trusted-by: a repeat's image has alt text (it would be read twice)");
    const marks = all(repeat, "li").length;
    if (marks !== items.length) out.push(`trusted-by: a repeat holds ${marks} marks, the row holds ${items.length}`);
  }
  return out;
}

/** The sitemap lists exactly the registered pages, each with its alternates. */
export function sitemapProblems(xml: string, expected: readonly { href: string; alternates: readonly Alternate[] }[]): string[] {
  const out: string[] = [];
  const entries = new Map<string, Map<string, string>>();
  for (const [, body = ""] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>([^<]*)<\/loc>/.exec(body)?.[1] ?? "";
    entries.set(loc, new Map([...body.matchAll(/hreflang="([^"]+)"\s+href="([^"]+)"/g)].map((m) => [m[1]!, m[2]!])));
  }
  for (const page of expected) {
    const entry = entries.get(page.href);
    if (!entry) {
      out.push(`${page.href} is not in the sitemap`);
      continue;
    }
    for (const alt of page.alternates) {
      if (!entry.has(alt.hreflang)) out.push(`${page.href} has no ${alt.hreflang} alternate in the sitemap`);
      else if (entry.get(alt.hreflang) !== alt.href) out.push(`${page.href}: its ${alt.hreflang} alternate in the sitemap is ${entry.get(alt.hreflang)}, not ${alt.href}`);
    }
  }
  for (const loc of entries.keys()) if (!expected.some((p) => p.href === loc)) out.push(`${loc} is in the sitemap but is not a registered page`);
  return out;
}
