// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { inlineScripts, missingAlt, brokenLinks, hreflangProblems, pairProblems, shareProblems, headProblems, headingProblems, ariaProblems, zeroProblems, trustedProblems, sitemapProblems, siteIndex } from "@/lib/checks";

const SITE = "https://get.madar-pos.cloud";
const doc = (body: string, head = "", attrs = 'lang="en" dir="ltr"') =>
  new DOMParser().parseFromString(`<!doctype html><html ${attrs}><head>${head}</head><body>${body}</body></html>`, "text/html");

describe("no inline script (the CSP would block it)", () => {
  it("passes a script with a src, and JSON-LD", () => {
    expect(inlineScripts(doc(`<script src="/assets/a.js"></script><script type="application/ld+json">{}</script>`))).toEqual([]);
  });
  it("fails a script with a body, and an on* attribute", () => {
    expect(inlineScripts(doc(`<script>alert(1)</script>`))).toEqual(["an inline <script>"]);
    expect(inlineScripts(doc(`<script type="module">import "x"</script>`))).toHaveLength(1);
    expect(inlineScripts(doc(`<button onclick="go()">x</button>`))).toEqual(["an onclick attribute on <button>"]);
  });
});

describe("every image has an alt", () => {
  it("passes a described image and a decorative one (alt empty)", () => {
    expect(missingAlt(doc(`<img src="/a.webp" alt="The till"><img src="/b.svg" alt="">`))).toEqual([]);
  });
  it("fails an image with no alt at all", () => {
    expect(missingAlt(doc(`<img src="/assets/a.webp">`))).toEqual(["<img> without alt: /assets/a.webp"]);
  });
});

describe("internal links", () => {
  const pages = new Map([
    ["/en/", doc(`<a href="/en/pricing/">p</a><a href="#day">d</a><section id="day"></section><a href="/en/features/#loyalty">l</a><a href="https://wa.me/1">w</a><a href="mailto:a@b.c">m</a>`)],
    ["/en/pricing/", doc(`<a href="/en/">home</a>`)],
    ["/en/features/", doc(`<section id="loyalty"></section>`)],
  ]);
  const site = siteIndex(pages, ["/llms.txt", "/og/en-home.jpg"]);
  it("passes links to pages, files and anchors that exist", () => {
    for (const [url, d] of pages) expect(brokenLinks(url, d, site)).toEqual([]);
    expect(brokenLinks("/x/", doc(`<a href="/llms.txt">l</a>`), site)).toEqual([]);
  });
  it("fails a page that is not there, an anchor that is not there, a folder without its slash, a relative link", () => {
    expect(brokenLinks("/en/", doc(`<a href="/en/nope/">x</a>`), site)).toEqual(["broken link /en/nope/"]);
    expect(brokenLinks("/en/", doc(`<a href="/en/features/#nope">x</a>`), site)).toEqual(["broken anchor /en/features/#nope"]);
    expect(brokenLinks("/en/", doc(`<a href="#nope">x</a>`), site)).toEqual(["broken anchor #nope"]);
    expect(brokenLinks("/en/", doc(`<a href="/en/pricing">x</a>`), site)).toEqual(["link without its trailing slash /en/pricing"]);
    expect(brokenLinks("/en/", doc(`<a href="pricing/">x</a>`), site)).toEqual(["relative link pricing/"]);
  });
  it("checks the site's own absolute links too", () => {
    expect(brokenLinks("/en/", doc(`<a href="${SITE}/en/gone/">x</a>`), site, SITE)).toEqual([`broken link ${SITE}/en/gone/`]);
    expect(brokenLinks("/en/", doc(`<a href="${SITE}/en/pricing/">x</a>`), site, SITE)).toEqual([]);
  });
});

describe("hreflang", () => {
  const head = (extra = "") => `<link rel="canonical" href="${SITE}/en/pricing/"><link rel="alternate" hreflang="en" href="${SITE}/en/pricing/"><link rel="alternate" hreflang="ar" href="${SITE}/ar/pricing/">${extra}`;
  const want = [{ hreflang: "en", href: `${SITE}/en/pricing/` }, { hreflang: "ar", href: `${SITE}/ar/pricing/` }, { hreflang: "x-default", href: `${SITE}/en/pricing/` }];
  it("passes the exact set, with the canonical", () => {
    expect(hreflangProblems(doc("", head(`<link rel="alternate" hreflang="x-default" href="${SITE}/en/pricing/">`)), want, `${SITE}/en/pricing/`)).toEqual([]);
  });
  it("fails a missing alternate, a wrong one and a wrong canonical", () => {
    expect(hreflangProblems(doc("", head()), want, `${SITE}/en/pricing/`)).toEqual(["hreflang x-default is missing"]);
    expect(hreflangProblems(doc("", head(`<link rel="alternate" hreflang="x-default" href="${SITE}/ar/pricing/">`)), want, `${SITE}/en/pricing/`)).toEqual([`hreflang x-default is ${SITE}/ar/pricing/, not ${SITE}/en/pricing/`]);
    expect(hreflangProblems(doc("", head(`<link rel="alternate" hreflang="x-default" href="${SITE}/en/pricing/"><link rel="alternate" hreflang="fr" href="${SITE}/fr/">`)), want, `${SITE}/en/pricing/`)).toEqual(["hreflang fr is not expected"]);
    expect(hreflangProblems(doc("", head(`<link rel="alternate" hreflang="x-default" href="${SITE}/en/pricing/">`)), want, `${SITE}/en/`)).toEqual([`canonical is ${SITE}/en/pricing/, not ${SITE}/en/`]);
  });
  it("fails a pair that does not point back", () => {
    const en = doc("", `<link rel="alternate" hreflang="en" href="${SITE}/en/x/"><link rel="alternate" hreflang="ar" href="${SITE}/ar/x/">`);
    const ar = doc("", `<link rel="alternate" hreflang="ar" href="${SITE}/ar/x/">`, 'lang="ar" dir="rtl"');
    expect(pairProblems(new Map([["/en/x/", en], ["/ar/x/", ar]]), SITE)).toEqual(["/ar/x/ does not list /en/x/ as its en alternate"]);
    const both = doc("", `<link rel="alternate" hreflang="en" href="${SITE}/en/x/"><link rel="alternate" hreflang="ar" href="${SITE}/ar/x/">`, 'lang="ar" dir="rtl"');
    expect(pairProblems(new Map([["/en/x/", en], ["/ar/x/", both]]), SITE)).toEqual([]);
    expect(pairProblems(new Map([["/en/x/", en]]), SITE)).toEqual(["/en/x/ names /ar/x/ as an alternate, which is not a page"]);
  });
});

describe("the share card", () => {
  const og = (image: string) => `<meta property="og:title" content="t"><meta property="og:description" content="d"><meta property="og:image" content="${image}"><meta name="twitter:card" content="summary_large_image">`;
  it("passes a card that is in the build", () => {
    expect(shareProblems(doc("", og(`${SITE}/og/en-home.jpg`)), new Set(["/og/en-home.jpg"]), SITE)).toEqual([]);
  });
  it("fails a card that is missing, off-site or not there at all", () => {
    expect(shareProblems(doc("", og(`${SITE}/og/en-gone.jpg`)), new Set(["/og/en-home.jpg"]), SITE)).toEqual(["og:image /og/en-gone.jpg is not in the build"]);
    expect(shareProblems(doc("", og(`/og/en-home.jpg`)), new Set(["/og/en-home.jpg"]), SITE)).toEqual(["og:image is not an absolute address on the site: /og/en-home.jpg"]);
    expect(shareProblems(doc("", ""), new Set(), SITE)).toEqual(["no og:title", "no og:description", "no og:image", "no twitter:card"]);
  });
});

describe("the head and the headings", () => {
  it("wants the page's language and direction, a title and a description", () => {
    expect(headProblems(doc("", `<title>T</title><meta name="description" content="D">`, 'lang="ar" dir="rtl"'), "ar")).toEqual([]);
    expect(headProblems(doc("", "", 'lang="en" dir="ltr"'), "ar")).toEqual(["lang is en, not ar", "dir is ltr, not rtl", "no <title>", "no description"]);
  });
  it("wants one h1 and no skipped level", () => {
    expect(headingProblems(doc(`<h1>a</h1><h2>b</h2><h3>c</h3><h2>d</h2>`))).toEqual([]);
    expect(headingProblems(doc(`<h2>b</h2>`))).toEqual(["0 <h1>"]);
    expect(headingProblems(doc(`<h1>a</h1><h1>b</h1>`))).toEqual(["2 <h1>"]);
    expect(headingProblems(doc(`<h1>a</h1><h3>c</h3>`))).toEqual(["heading level skipped: h1 → h3 (c)"]);
    expect(headingProblems(doc(`<h1>a</h1><div aria-hidden="true"><h4>x</h4></div>`))).toEqual([]);
  });
});

describe("what assistive tech meets", () => {
  it("passes named links and buttons, unique ids, real references", () => {
    expect(ariaProblems(doc(`<a href="/en/">Home</a><a href="/x/" aria-label="X"><svg></svg></a><a href="/y/"><img src="/l.png" alt="Rue"></a><button>Go</button><section aria-labelledby="t"><h2 id="t">T</h2></section><a href="https://x.y" target="_blank" rel="noopener">x</a>`))).toEqual([]);
  });
  it("fails a nameless link or button, a repeated id, a dangling reference, a hidden focusable, an unsafe new tab", () => {
    expect(ariaProblems(doc(`<a href="/x/"><svg></svg></a>`))).toEqual(["a link with no name → /x/"]);
    expect(ariaProblems(doc(`<button><svg></svg></button>`))).toEqual(["a button with no name"]);
    expect(ariaProblems(doc(`<p id="a"></p><p id="a"></p>`))).toEqual(['id "a" is used 2 times']);
    expect(ariaProblems(doc(`<section aria-labelledby="gone"></section>`))).toEqual(['aria-labelledby="gone" names nothing']);
    expect(ariaProblems(doc(`<div aria-hidden="true"><a href="/x/">x</a></div>`))).toEqual(["aria-hidden hides something focusable: <a>"]);
    expect(ariaProblems(doc(`<div aria-hidden="true"><a href="/x/" tabindex="-1">x</a></div>`))).toEqual([]);
    expect(ariaProblems(doc(`<a href="https://x.y" target="_blank">x</a>`))).toEqual(["target=_blank without rel=noopener → https://x.y"]);
  });
});

describe("a bare 0 in Arabic", () => {
  const ar = (body: string) => doc(body, "", 'lang="ar" dir="rtl"');
  it("passes a zero set as a figure, and the zeros inside figures", () => {
    expect(zeroProblems(ar(`<p>المرتب: <span class="num">0</span> جنيه</p><p>من 3,000 جنيه</p><p><span class="num">0.00</span></p><code>0</code>`))).toEqual([]);
  });
  it("fails a bare zero in running text", () => {
    expect(zeroProblems(ar(`<p>المرتب: 0 جنيه</p>`))).toEqual(['a bare 0 outside .num: "المرتب: 0 جنيه"']);
  });
  it("is only asked of Arabic text", () => {
    expect(zeroProblems(doc(`<p>Salary: 0 EGP</p>`))).toEqual([]);
    expect(zeroProblems(doc(`<p>Salary: 0 EGP</p><div lang="ar"><p>المرتب: 0 جنيه</p></div>`))).toHaveLength(1);
    expect(zeroProblems(ar(`<p lang="en">Salary: 0 EGP</p>`))).toEqual([]);
  });
});

describe("the trusted-by strip", () => {
  const shops = [{ slug: "rue", name: "Rue", href: "https://rue.madar-pos.cloud/", logo: true }, { slug: "drops", name: "Drops", href: "https://drops.madar-pos.cloud/", logo: false }];
  const strip = (items: string) => doc(`<main><section><ul data-trusted>${items}</ul></section><section></section></main>`);
  const rue = `<li data-shop="rue"><a href="https://rue.madar-pos.cloud/"><img src="/assets/rue-tile.x.webp" alt="Rue"><span>Rue</span></a></li>`;
  const drops = `<li data-shop="drops"><a href="https://drops.madar-pos.cloud/"><span>Drops</span></a></li>`;
  it("passes every shop, in order, with its logo or its name set in type", () => {
    expect(trustedProblems(strip(rue + drops), shops, new Set(["/assets/rue-tile.x.webp"]))).toEqual([]);
  });
  it("fails a missing strip, a missing shop, a wrong order, a missing asset, an image that is not its logo", () => {
    expect(trustedProblems(doc(`<main><section></section></main>`), shops, new Set())).toEqual(["no trusted-by list in the page's first section"]);
    expect(trustedProblems(strip(rue), shops, new Set(["/assets/rue-tile.x.webp"]))).toEqual(["trusted-by shows rue, not rue, drops"]);
    expect(trustedProblems(strip(drops + rue), shops, new Set(["/assets/rue-tile.x.webp"]))).toEqual(["trusted-by shows drops, rue, not rue, drops"]);
    expect(trustedProblems(strip(rue + drops), shops, new Set())).toEqual(["rue: its image /assets/rue-tile.x.webp is not in the build"]);
    expect(trustedProblems(strip(rue.replace('alt="Rue"', 'alt=""') + drops), shops, new Set(["/assets/rue-tile.x.webp"]))).toEqual(['rue: its logo\'s alt is "", not its name']);
    expect(trustedProblems(strip(rue.replace(/<img[^>]*>/, "") + drops), shops, new Set())).toEqual(["rue: its logo is missing"]);
    expect(trustedProblems(strip(rue + drops.replace("<span>Drops</span>", "<span></span>")), shops, new Set(["/assets/rue-tile.x.webp"]))).toEqual(["drops: its name is not on the page"]);
    expect(trustedProblems(strip(rue.replace("https://rue.madar-pos.cloud/", "https://evil.example/") + drops), shops, new Set(["/assets/rue-tile.x.webp"]))).toEqual(["rue: links to https://evil.example/, not https://rue.madar-pos.cloud/"]);
  });
});

describe("the trusted-by strip's repeats (it scrolls for ever, so the row is drawn several times)", () => {
  const shops = [{ slug: "rue", name: "Rue", href: "https://rue.madar-pos.cloud/", logo: true }];
  const files = new Set(["/assets/rue-logo.x.webp"]);
  const real = `<ul data-trusted><li data-shop="rue"><a href="https://rue.madar-pos.cloud/"><img src="/assets/rue-logo.x.webp" alt="Rue"></a></li></ul>`;
  const strip = (repeats: string) => doc(`<main><section><div data-trusted-track>${real}${repeats}</div></section></main>`);
  const repeat = `<ul data-trusted-repeat aria-hidden="true"><li><img src="/assets/rue-logo.x.webp" alt=""></li></ul>`;
  it("passes repeats that are hidden from assistive technology and hold nothing to focus", () => {
    expect(trustedProblems(strip(repeat + repeat), shops, files)).toEqual([]);
  });
  it("needs no name beside a logo: its alt carries it", () => {
    expect(trustedProblems(strip(""), shops, files)).toEqual([]);
  });
  it("fails a repeat a screen reader would read again, one with a link, one with a named image, one that is not the same row", () => {
    expect(trustedProblems(strip(repeat.replace(' aria-hidden="true"', "")), shops, files)).toEqual(["trusted-by: a repeat of the row is not aria-hidden"]);
    expect(trustedProblems(strip(repeat.replace("<img", '<a href="https://rue.madar-pos.cloud/"></a><img')), shops, files)).toEqual(["trusted-by: a repeat of the row holds a link"]);
    expect(trustedProblems(strip(repeat.replace('alt=""', 'alt="Rue"')), shops, files)).toEqual(["trusted-by: a repeat's image has alt text (it would be read twice)"]);
    expect(trustedProblems(strip(repeat.replace("<li>", "<li></li><li>")), shops, files)).toEqual(["trusted-by: a repeat holds 2 marks, the row holds 1"]);
  });
});

describe("the sitemap", () => {
  const entry = (loc: string, alts: [string, string][]) => `<url><loc>${loc}</loc>${alts.map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${h}"/>`).join("")}</url>`;
  const want = [{ href: `${SITE}/en/`, alternates: [{ hreflang: "en", href: `${SITE}/en/` }, { hreflang: "ar", href: `${SITE}/ar/` }] }, { href: `${SITE}/ar/`, alternates: [{ hreflang: "en", href: `${SITE}/en/` }, { hreflang: "ar", href: `${SITE}/ar/` }] }];
  const both: [string, string][] = [["en", `${SITE}/en/`], ["ar", `${SITE}/ar/`]];
  it("passes every page with its alternates", () => {
    expect(sitemapProblems(`<urlset>${entry(`${SITE}/en/`, both)}${entry(`${SITE}/ar/`, both)}</urlset>`, want)).toEqual([]);
  });
  it("fails a page left out, a page that should not be there, a missing alternate", () => {
    expect(sitemapProblems(`<urlset>${entry(`${SITE}/en/`, both)}</urlset>`, want)).toEqual([`${SITE}/ar/ is not in the sitemap`]);
    expect(sitemapProblems(`<urlset>${entry(`${SITE}/en/`, both)}${entry(`${SITE}/ar/`, both)}${entry(`${SITE}/`, [])}</urlset>`, want)).toEqual([`${SITE}/ is in the sitemap but is not a registered page`]);
    expect(sitemapProblems(`<urlset>${entry(`${SITE}/en/`, [["en", `${SITE}/en/`]])}${entry(`${SITE}/ar/`, both)}</urlset>`, want)).toEqual([`${SITE}/en/ has no ar alternate in the sitemap`]);
  });
});
