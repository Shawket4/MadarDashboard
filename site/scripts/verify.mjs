// Checks the built site (dist/) before it goes anywhere. No browser: it reads the files.
//   npm run build && npm run verify
//   PUBLIC_SHOW_FREE=false npm run build && PUBLIC_SHOW_FREE=false npm run verify
// It fails, saying what and where, on:
//   a page of the registry that was not built, or a page that was built and is not one;
//   a broken internal link or #anchor, a folder link without its slash, an asset a page
//   names that is not there; an executable inline script or on* attribute (the CSP blocks
//   it); an <img> with no alt; a wrong lang/dir, a missing title or description, not one
//   <h1>, a skipped heading level; a link or button with no name, a repeated id, a dangling
//   aria reference, something focusable under aria-hidden, a new tab without rel=noopener;
//   a missing or wrong hreflang or canonical, a pair that does not point back; a page
//   missing from the sitemap (or one too many), or its alternates; a share card that is not
//   in the build; a bare 0 in Arabic text outside a figure; a copy key one language lacks;
//   a trusted-by shop missing from the home hero, or its logo; a missing Markdown copy,
//   llms.txt entry or deploy file; an offline archive that does not match its manifest, or
//   whose pages' headers have drifted from the vhost's CSP; a service worker that fails when
//   run (in a stand-in scope) or does not answer from its archive; a script on a front door;
//   and the Free plan: with PUBLIC_SHOW_FREE=false, any page, Markdown copy, llms.txt,
//   sitemap, JSON-LD, share card or archive entry that still names it; shown, its pages missing.
// The checks themselves are src/lib/checks.ts and src/lib/free-markers.ts (unit-tested).
// The browser walk (widths, console, focus, reduced motion) is scripts/walk.mjs.
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";
import { PAGE_URLS, alternates, isLive, pageHref, TOP_FOLDERS } from "../src/lib/pages.ts";
import { SHOW_FREE, FREE_ENV } from "../src/lib/flags.ts";
import { freeLeaks } from "../src/lib/free-markers.ts";
import { parity, emptyStrings } from "../src/lib/i18n-check.ts";
import { route } from "../src/lib/routes.ts";
import { untar } from "../src/lib/tar.ts";
import { packKind, resolveInPack, namedAssets } from "../src/lib/pack.ts";
import { cspOf } from "../integrations/pack.mjs";
import { runWorker } from "./lib/worker-run.mjs";
import * as checks from "../src/lib/checks.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, "../dist");
const SITE = "https://get.madar-pos.cloud";
const problems = [];
const say = (where, found) => { for (const p of [].concat(found)) problems.push(`${where}: ${p}`); };
let ran = 0;
const check = (where, found) => { ran++; say(where, found); };

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else yield p;
  }
}
const names = [];
for await (const file of walk(dist)) names.push(`/${path.relative(dist, file).split(path.sep).join("/")}`);
if (!names.length) throw new Error("dist/ is empty: npm run build first");
const files = new Set(names);
const text = (name) => readFile(path.join(dist, name), "utf8");
const has = (name) => files.has(name);

// 0. Which build is this? The Free plan's switch must be the one it was built with.
const builtFree = has("/free/en/index.html") || has("/free/index.html");
if (builtFree !== SHOW_FREE && !(SHOW_FREE && !builtFree)) {
  console.log(`✗ dist/ was built with the Free plan shown, but ${FREE_ENV} now says hidden: build and verify with the same value.`);
  process.exit(1);
}

// 1. The pages, parsed.
const parse = (html) => {
  const window = new Window({ url: `${SITE}/`, settings: { disableJavaScriptEvaluation: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true, disableComputedStyleRendering: true } });
  window.document.write(html);
  return window.document;
};
const urlOf = (name) => (name.endsWith("/index.html") ? name.slice(0, -"index.html".length) : name);
const docs = new Map();
for (const name of names.filter((n) => n.endsWith(".html") && n !== "/get.html")) docs.set(urlOf(name), parse(await text(name)));

const doors = ["/", ...(SHOW_FREE ? ["/free/"] : [])];
const expected = new Map([
  ...PAGE_URLS.map((u) => [u.href, { lang: u.lang, canonical: `${SITE}${u.href}`, alternates: alternates(u.key) }]),
  ["/", { lang: "en", canonical: `${SITE}/`, alternates: alternates("home") }],
  ...(SHOW_FREE ? [["/free/", { lang: "en", canonical: `${SITE}/free/`, alternates: alternates("free") }]] : []),
  ["/404.html", { lang: "en", canonical: "", alternates: [] }],
]);
for (const url of expected.keys()) check(url, docs.has(url) ? [] : ["this page was not built"]);
for (const url of docs.keys()) check(url, expected.has(url) ? [] : ["built, but not a page of the registry (src/lib/pages.ts)"]);

const site = checks.siteIndex(docs, names.filter((n) => !n.endsWith("/index.html")));
const abs = (list) => list.map((a) => ({ hreflang: a.hreflang, href: `${SITE}${a.href}` }));
for (const [url, doc] of docs) {
  const want = expected.get(url);
  if (!want) continue;
  check(url, checks.inlineScripts(doc));
  check(url, checks.missingAlt(doc));
  check(url, checks.brokenLinks(url, doc, site, SITE));
  check(url, checks.headProblems(doc, want.lang));
  check(url, checks.headingProblems(doc));
  check(url, checks.ariaProblems(doc));
  check(url, checks.zeroProblems(doc));
  check(url, checks.shareProblems(doc, files, SITE));
  if (url !== "/404.html") check(url, checks.hreflangProblems(doc, abs(want.alternates), want.canonical));
  // Every file the page names is in the build.
  const refs = [...doc.querySelectorAll("script[src], img[src], link[href]:not([rel=canonical]):not([rel=alternate])")].map((el) => el.getAttribute("src") ?? el.getAttribute("href"));
  check(url, [...new Set(refs)].filter((r) => r.startsWith("/") && !has(r.split(/[?#]/)[0])).map((r) => `names ${r}, which is not in the build`));
  check(url, namedAssets(await text(url.endsWith("/") ? `${url}index.html` : url)).filter((a) => !has(a)).map((a) => `names ${a}, which is not in the build`));
}
check("hreflang pairs", checks.pairProblems(new Map([...docs].filter(([url]) => PAGE_URLS.some((u) => u.href === url))), SITE));
check("sitemap.xml", has("/sitemap.xml") ? checks.sitemapProblems(await text("/sitemap.xml"), PAGE_URLS.map((u) => ({ href: `${SITE}${u.href}`, alternates: abs(alternates(u.key)) }))) : ["missing"]);

// 2. Trusted by: every shop in the home page's hero, in both languages, with its logo.
const trusted = JSON.parse(await readFile(path.resolve(here, "../src/data/trusted.json"), "utf8")).shops;
for (const shop of trusted) for (const kind of ["logo", "tile"]) if (shop[kind]) check("trusted", await readFile(path.resolve(here, "../src/assets/trusted", shop[kind].file)).then(() => [], () => [`${shop.slug}: src/assets/trusted/${shop[kind].file} is missing (npm run trusted)`]));
for (const lang of ["en", "ar"]) {
  const home = docs.get(pageHref(lang, "home"));
  if (home) check(pageHref(lang, "home"), checks.trustedProblems(home, trusted.map((s) => ({ slug: s.slug, name: s.name, href: s.href, logo: Boolean(s.tile) })), files));
}

// 3. The copy: both languages have the same lines, none empty.
const { en } = await import("../src/i18n/en.ts");
const { ar } = await import("../src/i18n/ar.ts");
const rewards = await import("../src/i18n/pages/rewards.ts");
for (const [what, a, b] of [["src/i18n", en, ar], ["src/i18n/pages/rewards.ts", rewards.en, rewards.ar]]) {
  const { missing, extra } = parity(a, b);
  check(what, [...missing.map((k) => `Arabic lacks ${k}`), ...extra.map((k) => `Arabic has ${k}, English does not`), ...[...emptyStrings(a), ...emptyStrings(b)].filter((k) => !k.endsWith(".tag")).map((k) => `${k} is empty`)]);
}

// 4. What the deploy and agents rely on.
for (const u of PAGE_URLS) check(u.href, has(`${u.href}index.md`) ? [] : ["its Markdown copy (index.md) is missing"]);
for (const file of ["/get.html", "/index.md", "/404.html", "/404.md", "/llms.txt", "/llms-full.txt", "/robots.txt", "/sitemap.xml", "/sitemap-index.xml", "/sw.js", "/site.webmanifest", "/favicon.ico", "/.well-known/mcp.json", ...(SHOW_FREE ? ["/free/index.md"] : [])]) check(file, has(file) ? [] : ["missing from the build"]);
if (has("/get.html")) check("/get.html", (await text("/get.html")) === (await text("/index.html")) ? [] : ["is not the root page"]);
if (has("/robots.txt")) check("/robots.txt", (await text("/robots.txt")).includes(`Sitemap: ${SITE}/sitemap.xml`) ? [] : ["does not name the sitemap"]);
if (has("/llms.txt")) {
  const llms = await text("/llms.txt");
  check("/llms.txt", [...llms.matchAll(/\]\((https:\/\/get\.madar-pos\.cloud[^)#]*)\)/g)].map((m) => m[1].slice(SITE.length)).filter((p) => !has(p) && !has(`${p}index.html`)).map((p) => `links ${p}, which is not in the build`));
  check("/llms.txt", ["## For developers", "https://api.madar-pos.cloud/mcp", "/.well-known/mcp.json", ...PAGE_URLS.map((u) => `${SITE}${u.href}index.md`)].filter((needle) => !llms.includes(needle)).map((n) => `lacks ${n}`));
}
// The front doors carry no script (owner): readable as they are.
for (const door of doors) if (docs.has(door)) check(door, docs.get(door).querySelectorAll("script[src]").length ? ["a front door has a script"] : []);
// The addresses the vhost answers (src/lib/routes.ts mirrors deploy/nginx/get.madar-pos.cloud).
const kind = async (file) => (has(`/${file}`) ? "file" : names.some((n) => n.startsWith(`/${file.replace(/\/$/, "")}/`)) ? "dir" : null);
const answer = (pathname, accept = "text/html") => route({ pathname, accept, mode: "nginx" }, kind);
for (const [pathname, accept, want] of [
  ["/", "text/html", { status: 200, file: "get.html" }], ["/", "text/markdown", { status: 200, file: "index.md" }],
  ["/en/pricing/", "text/markdown", { status: 200, file: "en/pricing/index.md" }], ["/ar/faq/", "text/html", { status: 200, file: "ar/faq/index.html" }],
  ["/no-such-page", "text/html", { status: 404, file: "404.html" }], ["/no-such-page", "text/markdown", { status: 404, file: "404.md" }],
  ["/pricing", "text/html", { redirect: "/en/pricing/" }], ["/en/pricing", "text/html", { redirect: "/en/pricing/" }], ["/developers", "text/html", { redirect: "/en/developers/" }],
  // The Free page's addresses: its pages while Free is shown, the 404 page while it is hidden.
  ["/free/", "text/html", SHOW_FREE ? { status: 200, file: "free/index.html" } : { status: 404, file: "404.html" }],
  ["/free/en/", "text/html", SHOW_FREE ? { status: 200, file: "free/en/index.html" } : { status: 404, file: "404.html" }],
  ["/free/ar/", "text/html", SHOW_FREE ? { status: 200, file: "free/ar/index.html" } : { status: 404, file: "404.html" }],
  ["/en/free/", "text/html", { redirect: "/free/en/" }],
]) {
  const got = await answer(pathname, accept);
  check(`address ${pathname} (${accept})`, Object.entries(want).every(([k, v]) => got[k] === v) ? [] : [`answers ${JSON.stringify(got)}, not ${JSON.stringify(want)}`]);
}

// 5. The offline archive and its worker.
if (has("/sw.js")) {
  const sw = await text("/sw.js");
  const manifest = JSON.parse(/^const PACK = (\{.*\});$/m.exec(sw)?.[1] ?? "null");
  const headers = JSON.parse(/^const PAGE_HEADERS = (\{.*\});$/m.exec(sw)?.[1] ?? "null");
  if (!manifest || !headers) check("/sw.js", ["has no manifest in front"]);
  else {
    const archive = await readFile(path.join(dist, manifest.url)).catch(() => null);
    if (!archive) check("/sw.js", [`names ${manifest.url}, which is not in the build`]);
    else {
      const packed = untar(new Uint8Array(archive));
      const answers = new Set(manifest.files);
      check(manifest.url, [
        ...(createHash("sha256").update(archive).digest("hex").startsWith(manifest.version) ? [] : ["its name is not its content's hash"]),
        ...(packed.length === manifest.count ? [] : [`holds ${packed.length} files, the manifest says ${manifest.count}`]),
        ...packed.filter((f) => !packKind(f.name, TOP_FOLDERS)).map((f) => `holds ${f.name}, which is not the archive's to hold`),
        ...[...expected.keys()].filter((url) => !answers.has(url)).map((url) => `does not hold the page ${url}`),
        ...manifest.files.filter((f) => !has(f) && !has(`${f}index.html`)).map((f) => `answers ${f}, which is not in the build`),
      ]);
      for (const f of packed.filter((p) => p.name.endsWith(".html"))) check(manifest.url, namedAssets(new TextDecoder().decode(f.body)).filter((a) => !resolveInPack(a, answers, manifest.shots)).map((a) => `${f.name} names ${a}, which the archive lacks`));
    }
    // A page answered from the archive carries the vhost's own CSP (when the vhost is in this checkout).
    const vhost = cspOf(await readFile(path.resolve(here, "../../deploy/nginx/madar-csp-public.conf"), "utf8").catch(() => ""));
    if (vhost) check("/sw.js", headers["content-security-policy"] === vhost ? [] : ["its pages' Content-Security-Policy is not the vhost's (deploy/nginx/madar-csp-public.conf)"]);
    check("/sw.js", /script-src 'self'/.test(headers["content-security-policy"] ?? "") && !/script-src[^;]*'unsafe-inline'/.test(headers["content-security-policy"]) ? [] : ["its CSP allows inline scripts"]);
  }
}

// 5b. The worker itself, run in a stand-in scope (scripts/lib/worker-run.mjs): it evaluates,
// installs, unpacks its archive, and answers from it.
if (has("/sw.js")) {
  const found = [];
  try {
    const worker = await runWorker(dist, SITE);
    for (const type of ["fetch", "install", "activate", "message"]) if (!worker.listeners.includes(type)) found.push(`listens for no "${type}"`);
    await worker.lifecycle("install");
    await worker.lifecycle("activate");
    await worker.lifecycle("message", "unpack");
    const packs = worker.asked.filter((p) => p.startsWith("/assets/pack."));
    if (packs.length !== 1) found.push(`fetched the archive ${packs.length} times, not once`);
    worker.asked.length = 0;
    const page = await worker.get("/en/pricing/");
    if (page?.status !== 200 || !(await page.text()).includes("<h1")) found.push("does not answer /en/pricing/ from the archive");
    else if (!/script-src 'self'/.test(page.headers.get("content-security-policy") ?? "")) found.push("answers a page without the Content-Security-Policy");
    const image = names.find((n) => /^\/assets\/.+_[\w-]+\.webp$/.test(n));
    if (image && (await worker.get(image, "no-cors"))?.headers.get("content-type") !== "image/webp") found.push(`does not answer the image ${image}`);
    if ((await worker.get("/en/pricing"))?.status !== 301) found.push("does not send /en/pricing to /en/pricing/");
    if (worker.asked.length) found.push(`went to the network for ${worker.asked.slice(0, 3).join(", ")} after unpacking`);
    if ((await worker.get("/sitemap.xml", "no-cors")) !== null) found.push("answers /sitemap.xml, which is not the archive's");
    worker.offline();
    if ((await worker.get("/en/no-such-page/"))?.status !== 404) found.push("offline, an unknown address is not the 404 page");
    if ((await worker.get("/ar/"))?.status !== 200) found.push("offline, /ar/ does not open");
  } catch (error) {
    found.push(`fails when run: ${error?.message ?? error}`);
  }
  check("/sw.js (run)", found);
}

// 6. The Free plan: all of it while shown, none of it while hidden.
if (SHOW_FREE) {
  check("Free shown", ["/free/index.html", "/free/en/index.html", "/free/ar/index.html", "/og/en-free.jpg", "/og/ar-free.jpg"].filter((f) => !has(f)).map((f) => `${f} is missing`));
  for (const lang of ["en", "ar"]) {
    const home = docs.get(pageHref(lang, "home"));
    check(`Free shown: ${pageHref(lang, "home")}`, home && [...home.querySelectorAll("header a[href]")].some((a) => a.getAttribute("href") === pageHref(lang, "free")) ? [] : ["the header does not link the Free page"]);
  }
  check("Free shown: sitemap.xml", (await text("/sitemap.xml")).includes(`${SITE}/free/en/`) ? [] : ["the Free page is not in the sitemap"]);
} else {
  check("Free hidden", names.filter((n) => n.startsWith("/free/") || /-free\.jpg$/.test(n)).map((n) => `${n} is in the build`));
  // Every text file a visitor, a crawler or an agent can read; the worker's list of addresses.
  for (const name of names.filter((n) => /\.(html|md|txt|xml|webmanifest)$/.test(n) || n === "/.well-known/mcp.json")) {
    check(`Free hidden: ${name}`, [...new Set(freeLeaks(await text(name)))].map((what) => `still names the Free plan (${what})`));
  }
  if (has("/sw.js")) check("Free hidden: /sw.js", (JSON.parse(/^const PACK = (\{.*\});$/m.exec(await text("/sw.js"))?.[1] ?? "{}").files ?? []).filter((f) => freeLeaks(f).length).map((f) => `the archive answers ${f}`));
  check("Free hidden", isLive("free") ? ["the registry still has the Free page"] : []);
}

if (problems.length) {
  console.log(`✗ ${problems.length} problem(s), the Free plan ${SHOW_FREE ? "shown" : "hidden"}:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`✓ verify (the Free plan ${SHOW_FREE ? "shown" : "hidden"}): ${docs.size} pages, ${names.length} files, ${ran} checks, clean`);
