// Madar marketing site: get.madar-pos.cloud
// Static output: every page is prerendered HTML, in English (/en/…) and Arabic (/ar/…).
// The page registry (src/lib/pages.ts) decides what is built; the Free plan's switch
// (src/lib/flags.ts, PUBLIC_SHOW_FREE) decides whether the Free pages are among them.
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { copyFile, access, readFile, writeFile, readdir, rm } from "node:fs/promises";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { promisify } from "node:util";
import { brotliCompress, gzip, constants as zlib } from "node:zlib";
import { execSync } from "node:child_process";
import { pack } from "./integrations/pack.mjs";
import { agentFiles } from "./scripts/agent-files.mjs";
import { PAGES, PAGE_URLS, langsOf, pageFile, alternates, isLive } from "./src/lib/pages.ts";
import { SHOW_FREE, FREE_ENV } from "./src/lib/flags.ts";

export const SITE = "https://get.madar-pos.cloud";
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const exists = (p) => access(p).then(() => true, () => false);
const absolute = (href) => new URL(href, SITE).href;

/**
 * The page registry against the source: every registered page has its file and its copy in
 * each of its languages, and every page file is registered. Fails the build, saying what is
 * missing and where, before anything is built.
 */
function registry() {
  return {
    name: "madar-registry",
    hooks: {
      "astro:config:setup": async ({ logger }) => {
        const src = here("./src/");
        const { en } = await import("./src/i18n/en.ts");
        const { ar } = await import("./src/i18n/ar.ts");
        const copy = { en, ar };
        const problems = [];
        const files = new Set();
        for (const page of PAGES) {
          const file = pageFile(page);
          files.add(file);
          if (!(await exists(path.join(src, file)))) problems.push(`page "${page.key}" is registered but src/${file} is missing`);
          const own = (await exists(path.join(src, `i18n/pages/${page.key}.ts`))) ? await import(`./src/i18n/pages/${page.key}.ts`) : null;
          for (const lang of langsOf(page.key)) {
            if (typeof copy[lang].meta[page.key] !== "object" && !own?.[lang]) {
              problems.push(`page "${page.key}" has no ${lang === "ar" ? "Arabic" : "English"} copy (meta.${page.key} in src/i18n/${lang}.ts, or \`export const ${lang}\` in src/i18n/pages/${page.key}.ts)`);
            }
          }
        }
        for (const entry of await readdir(path.join(src, "pages/[lang]"))) {
          if (entry.endsWith(".astro") && !files.has(`pages/[lang]/${entry}`)) problems.push(`src/pages/[lang]/${entry} is not in the page registry (src/lib/pages.ts): add it there, or run npm run new:page`);
        }
        if (problems.length) throw new Error(`The page registry and the source disagree:\n  ${problems.join("\n  ")}`);
        logger.info(`${FREE_ENV}: the Free plan is ${SHOW_FREE ? "shown" : "HIDDEN (its pages are not built)"}`);
      },
    },
  };
}

/**
 * After the pages are built: the root page under the name the get vhost serves it by
 * (get.html, deploy/nginx/get.madar-pos.cloud), the sitemap as sitemap.xml (robots.txt
 * points there), and, while the Free plan is hidden, its share cards out of the build.
 */
function finish() {
  return {
    name: "madar-finish",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const out = fileURLToPath(dir);
        await copyFile(`${out}index.html`, `${out}get.html`);
        if (await exists(`${out}sitemap-0.xml`)) await copyFile(`${out}sitemap-0.xml`, `${out}sitemap.xml`);
        if (!SHOW_FREE) for (const card of await readdir(`${out}og`)) if (/-free\.jpg$/.test(card)) await rm(`${out}og/${card}`);
      },
    },
  };
}

/**
 * The sitemap's <lastmod>: the date of the last commit that touched the site's source, so
 * it moves when the pages do and not on every rebuild; the build date where git history
 * is not there.
 */
function lastModified() {
  try {
    const out = execSync("git log -1 --format=%cI -- src public", { cwd: here("."), stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    if (out) return new Date(out);
  } catch {}
  return new Date();
}

/**
 * Precompressed copies beside every text file (.br and .gz), for nginx to send as they are
 * (brotli_static, gzip_static). The originals stay for clients that want neither. Last, so
 * get.html, sitemap.xml, the Markdown copies and sw.js get theirs too.
 */
function precompress() {
  const TEXT = /\.(html|css|js|mjs|json|svg|xml|txt|md|webmanifest)$/;
  const MIN = 1024;
  const br = promisify(brotliCompress);
  const gz = promisify(gzip);
  async function* walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) yield* walk(p);
      else if (TEXT.test(entry.name)) yield p;
    }
  }
  return {
    name: "madar-precompress",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        let files = 0, before = 0, after = 0;
        for await (const file of walk(fileURLToPath(dir))) {
          const body = await readFile(file);
          if (body.length < MIN) continue;
          const [b, g] = await Promise.all([
            br(body, { params: { [zlib.BROTLI_PARAM_QUALITY]: 11, [zlib.BROTLI_PARAM_MODE]: zlib.BROTLI_MODE_TEXT, [zlib.BROTLI_PARAM_SIZE_HINT]: body.length } }),
            gz(body, { level: 9 }),
          ]);
          if (b.length < body.length * 0.95) await writeFile(`${file}.br`, b);
          if (g.length < body.length * 0.95) await writeFile(`${file}.gz`, g);
          files++; before += body.length; after += Math.min(b.length, body.length);
        }
        logger.info(`${files} files precompressed: ${(before / 1e6).toFixed(2)} MB → ${(after / 1e6).toFixed(2)} MB with brotli`);
      },
    },
  };
}

export default defineConfig({
  site: SITE,
  trailingSlash: "always",
  build: {
    format: "directory",
    inlineStylesheets: "auto",
    // nginx serves /assets/ with a one-year immutable cache: every hashed file goes there.
    assets: "assets",
  },
  integrations: [
    registry(),
    sitemap({
      // Only the registry's live pages: the root and /free/ are bilingual signposts to them,
      // and 404 is not a page. Each with its alternates, as its own hreflang says.
      filter: (page) => PAGE_URLS.some((u) => absolute(u.href) === page),
      lastmod: lastModified(),
      serialize: (item) => {
        const key = PAGE_URLS.find((u) => absolute(u.href) === item.url)?.key;
        return key && isLive(key) ? { ...item, links: alternates(key).map((a) => ({ url: absolute(a.href), lang: a.hreflang })) } : item;
      },
    }),
    finish(),
    // Markdown copies, /index.md and llms.txt, read back from the built pages.
    agentFiles(SITE),
    // The whole site as one archive and the service worker that serves it.
    pack(),
    precompress(),
  ],
  vite: {
    plugins: [tailwindcss()],
    // The share cards there are (public/og, made by scripts/og.mjs), for a page to pick its
    // own (lib/site.ts, ogImagePath). Listed here, beside the config, so it does not depend
    // on where the build is run from.
    define: { __OG_CARDS__: JSON.stringify(readdirSync(here("./public/og"))) },
    build: {
      // Never inline a script: Astro inlines a page's script under 4 KB, and the CSP
      // (script-src 'self') blocks inline scripts, so it would silently never run.
      // `npm run verify` fails on one all the same.
      assetsInlineLimit: (file) => (/\.[cm]?js$/.test(file) ? false : undefined),
    },
    resolve: {
      // Code shared with the dashboard (../shared): the apps' list, dates, the Meta Pixel.
      alias: { "@shared": here("../shared") },
    },
    server: { fs: { allow: [here("."), here("../shared")] } },
  },
});
