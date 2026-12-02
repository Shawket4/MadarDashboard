// The browser walk: every page, in both languages, at 390, 820 and 1440 px, in a real
// Chromium, against a running site.
//   SITE_URL=https://get.madar-pos.cloud npm run walk      the live site
//   npm run preview & npm run walk                         the local build (the default: http://localhost:5194)
//   CHROME_PATH=…        the browser to drive (else the installed Chrome)
//   SHOTS=dir            where the screenshots go (default: node_modules/.walk)
//   WIDTHS=390,1440      to narrow; PAGES=/en/,/ar/pricing/ to narrow; LIST=1 only lists what it would visit
// The Free plan's switch (PUBLIC_SHOW_FREE, as the site was built) decides what it expects:
// hidden, it walks less (home and pricing, where Free used to show) and checks the old Free
// addresses answer 404.
// It fails on: a console error or an uncaught one; a request that failed or answered 4xx/5xx
// (the site's own); a horizontal scrollbar; a broken image or one without alt; not one <h1>;
// a wrong lang or dir; on the home page, a trusted-by logo that is not on show in the first
// section; a keyboard stop with no visible focus ring; a bare 0 in Arabic text not set in
// Plex Mono; and, under reduced motion, anything still hidden or still moving.
// What needs no browser is `npm run verify`.
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PAGE_URLS, pageHref } from "../src/lib/pages.ts";
import { SHOW_FREE } from "../src/lib/flags.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const base = (process.env.SITE_URL ?? "http://localhost:5194").replace(/\/$/, "");
const shots = path.resolve(process.env.SHOTS ?? path.join(here, "../node_modules/.walk"));
const widths = (process.env.WIDTHS ?? "390,820,1440").split(",").map(Number);
const only = process.env.PAGES?.split(",");

/** What to visit: { url, lang, name, home?, status? }. */
const targets = [
  { url: "/", lang: "en", name: "root" },
  ...(SHOW_FREE ? [{ url: "/free/", lang: "en", name: "free-door" }] : []),
  ...PAGE_URLS.filter((u) => SHOW_FREE || ["home", "pricing"].includes(u.key)).map((u) => ({ url: u.href, lang: u.lang, name: `${u.lang}-${u.key}`, home: u.key === "home" })),
  { url: "/en/no-such-page/", lang: "en", name: "not-found", status: 404 },
  // Hidden, the Free page's addresses are the 404 page.
  ...(SHOW_FREE ? [] : ["/free/", pageHref("en", "free"), pageHref("ar", "free")].map((url, i) => ({ url, lang: "en", name: `free-gone-${i}`, status: 404 }))),
].filter((t) => !only || only.includes(t.url));

if (process.env.LIST) {
  console.log(`${base}, the Free plan ${SHOW_FREE ? "shown" : "hidden"}, widths ${widths.join(", ")}:\n  ${targets.map((t) => `${t.url}${t.status ? ` (expects ${t.status})` : ""}`).join("\n  ")}`);
  process.exit(0);
}

await mkdir(shots, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
const problems = [];
// Chrome's own page transition rejects with this when it skips one; nothing on the page changes.
const benign = (text) => /AbortError: Transition was skipped/.test(text);
let views = 0;

async function visit(target, width, reduced) {
  const tag = `${target.name}@${width}${reduced ? " (reduced motion)" : ""}`;
  const say = (what) => problems.push(`${tag}: ${what}`);
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference", serviceWorkers: "block" });
  const page = await context.newPage();
  const expectStatus = target.status ?? 200;
  page.on("console", (m) => { if (m.type() === "error" && !benign(m.text()) && !(expectStatus === 404 && /404/.test(m.text()))) say(`console: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => { if (!benign(String(e))) say(`uncaught: ${String(e).slice(0, 200)}`); });
  page.on("requestfailed", (r) => { if (r.url().startsWith(base) && !/ERR_ABORTED/.test(r.failure()?.errorText ?? "")) say(`request failed: ${r.url().slice(base.length)} (${r.failure()?.errorText})`); });
  page.on("response", (r) => { if (r.url().startsWith(base) && r.status() >= 400 && !(r.url() === base + target.url && r.status() === expectStatus)) say(`${r.status()} for ${r.url().slice(base.length)}`); });

  const response = await page.goto(base + target.url, { waitUntil: "networkidle" });
  if (response?.status() !== expectStatus) say(`answered ${response?.status()}, not ${expectStatus}`);
  await page.waitForTimeout(reduced ? 300 : 2200); // the first screen's entrance
  await page.screenshot({ path: path.join(shots, `${target.name}-${width}${reduced ? "-reduced" : ""}-top.jpg`), type: "jpeg", quality: 72 });

  if (target.home && !reduced) {
    // The trusted-by logos are on show in the first section, before any scrolling.
    const strip = await page.evaluate(() => {
      const first = document.querySelector("main > section");
      const list = first?.querySelector("[data-trusted]");
      return [...(list?.querySelectorAll("[data-shop]") ?? [])].map((item) => {
        const img = item.querySelector("img");
        const r = (img ?? item).getBoundingClientRect();
        let opacity = 1;
        for (let el = img ?? item; el; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
        return { shop: item.getAttribute("data-shop"), img: Boolean(img), loaded: !img || (img.complete && img.naturalWidth > 0), width: r.width, height: r.height, top: r.top + scrollY, bottom: r.bottom + scrollY, screen: innerHeight, opacity, name: (img?.alt || item.textContent).trim(), mono: !img || getComputedStyle(img).filter.includes("brightness(0)") };
      });
    });
    if (!strip.length) say("no trusted-by strip in the first section");
    for (const s of strip) {
      if (!s.loaded) say(`trusted-by: ${s.shop}'s logo did not load`);
      // On the first screen without scrolling (owner, 2026-12-02): the row's height, not where a drifting logo happens to be.
      if (s.bottom > s.screen) say(`trusted-by: below the first screen by ${Math.round(s.bottom - s.screen)} px at ${s.screen} px tall`);
      if (s.width < 24 || s.height < 24) say(`trusted-by: ${s.shop} is ${Math.round(s.width)}×${Math.round(s.height)} px`);
      // Faint on purpose (owner, 2026-12-02), but there: not hidden, and in the one tone.
      if (s.opacity < 0.25) say(`trusted-by: ${s.shop} is all but hidden (opacity ${s.opacity.toFixed(2)})`);
      if (!s.mono) say(`trusted-by: ${s.shop} is not in the one tone`);
      if (!s.name) say(`trusted-by: ${s.shop} is not named (its logo's alt, or its name in type)`);
    }
  }

  // Walk down the page so lazy images load and what scrolls in arrives.
  await page.evaluate(async () => {
    const step = Math.round(innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
    scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 400));
  });
  await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete), null, { timeout: 15000 }).catch(() => say("images still loading after 15 s"));
  // What scrolled in is given time to finish arriving: the last of a staggered group is
  // still fading in for a moment after the scroll ends, and that is not "hidden" (the live
  // walk of 2026-12-02 reported the rewards page's last questions at 94 to 99% opacity).
  await page.waitForFunction(() => Array.from(document.querySelectorAll("[data-reveal], [data-intro]")).every((el) => !el.getClientRects().length || Number(getComputedStyle(el).opacity) >= 0.99), null, { timeout: 4000 }).catch(() => {});

  const facts = await page.evaluate(() => {
    const root = document.documentElement;
    // A bare 0 in Arabic text must be set in Plex Mono (in the Arabic face it reads as ٥).
    const zeros = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || !/(^|[^\d.,:])0([.,]0+)?($|[^\d.,:%])/.test(node.textContent) || el.closest("script, style, svg, [hidden], dialog:not([open])")) continue;
      if (el.closest("[lang]")?.getAttribute("lang") !== "ar") continue;
      if (!/^"?IBM Plex Mono/.test(getComputedStyle(el).fontFamily)) zeros.push(node.textContent.trim().slice(0, 50));
    }
    return {
      lang: root.lang,
      dir: root.dir,
      overflow: root.scrollWidth - innerWidth,
      height: root.scrollHeight,
      h1: document.querySelectorAll("h1").length,
      broken: Array.from(document.images).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src),
      noAlt: Array.from(document.images).filter((i) => !i.hasAttribute("alt")).length,
      zeros,
      hidden: Array.from(document.querySelectorAll("[data-reveal], [data-intro]")).filter((el) => el.getClientRects().length && Number(getComputedStyle(el).opacity) < 0.99).length,
      held: document.querySelectorAll(".pre").length,
      moving: document.getAnimations().filter((a) => a.playState === "running").length,
    };
  });
  if (facts.lang !== target.lang) say(`lang=${facts.lang}`);
  if (facts.dir !== (target.lang === "ar" ? "rtl" : "ltr")) say(`dir=${facts.dir}`);
  if (facts.overflow > 1) say(`horizontal overflow ${facts.overflow}px`);
  if (facts.h1 !== 1) say(`${facts.h1} <h1>`);
  if (facts.broken.length) say(`broken images: ${facts.broken.slice(0, 3).join(", ")}`);
  if (facts.noAlt) say(`${facts.noAlt} image(s) without alt`);
  if (facts.zeros.length) say(`a bare 0 in Arabic outside Plex Mono: ${facts.zeros.slice(0, 3).join(" | ")}`);
  if (facts.hidden) say(`${facts.hidden} thing(s) still hidden after scrolling the whole page`);
  if (reduced && facts.held) say(`${facts.held} thing(s) held back (.pre) under reduced motion`);
  if (reduced && facts.moving) say(`${facts.moving} animation(s) running under reduced motion`);

  if (!reduced) {
    // Keyboard: the first stops (the skip link, the header) each show a focus ring.
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return { what: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}"`, ring: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2, shown: r.width > 0 && r.height > 0 };
      });
      if (!focus) break;
      if (!focus.ring) say(`no visible focus ring on ${focus.what}`);
      if (!focus.shown) say(`focus is on something not on show: ${focus.what}`);
    }
  }
  await page.screenshot({ path: path.join(shots, `${target.name}-${width}${reduced ? "-reduced" : ""}-full.jpg`), fullPage: true, type: "jpeg", quality: 60 });
  await context.close();
  views++;
  return facts.height;
}

for (const target of targets) {
  for (const width of widths) {
    const height = await visit(target, width, false);
    console.log(`${target.name}@${width}: ${height}px tall`);
  }
  // Reduced motion: once per page, at the phone's width (most visitors) and the widest.
  for (const width of [widths[0], widths[widths.length - 1]]) await visit(target, width, true);
}
await browser.close();
if (problems.length) {
  console.log(`✗ ${problems.length} problem(s) on ${base} (the Free plan ${SHOW_FREE ? "shown" : "hidden"}):\n  ${problems.join("\n  ")}\nScreenshots: ${shots}`);
  process.exit(1);
}
console.log(`✓ walk: ${views} page views on ${base} (the Free plan ${SHOW_FREE ? "shown" : "hidden"}), clean. Screenshots: ${shots}`);
