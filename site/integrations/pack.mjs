// The archive (site/README.md, "The archive"). After the build, every file a visit needs, in
// both languages, goes into one tar beside the hashed assets: assets/pack.<hash>.tar, with
// brotli and gzip copies for nginx to send as they are. Then the service worker that unpacks
// it (sw/sw.ts) is bundled into /sw.js, with the archive's manifest in front.
// What goes in and which width of an image is kept are src/lib/pack.ts's rules, shared with
// the worker; the tar is src/lib/tar.ts (both unit-tested). The build fails if a page names
// an asset the archive lacks.
import { readFile, writeFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createHash } from "node:crypto";
import { promisify } from "node:util";
import { brotliCompress, gzip, constants as zlib } from "node:zlib";
import { build } from "vite";
import { TOP_FOLDERS } from "../src/lib/pages.ts";
import { packKind, shotGroup, pickShot, addressOf, resolveInPack, namedAssets, webpSize } from "../src/lib/pack.ts";
import { tar } from "../src/lib/tar.ts";

/** The CSP nginx sends with every page (deploy/nginx/madar-csp-public.conf): the worker sends the same. */
const CSP_FILE = fileURLToPath(new URL("../../deploy/nginx/madar-csp-public.conf", import.meta.url));
/** Used when the vhost's file is not in the checkout (a build of site/ alone). Keep it in step with it. */
const CSP_FALLBACK = "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval' https://static.cloudflareinsights.com https://cloud.umami.is https://connect.facebook.net; connect-src 'self' https://cloudflareinsights.com https://gateway.umami.is https://www.facebook.com; font-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

/** The policy in the vhost's snippet, or null. */
export const cspOf = (conf) => /add_header Content-Security-Policy "([^"]+)"/.exec(conf)?.[1] ?? null;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else yield p;
  }
}

export function pack() {
  return {
    name: "madar-pack",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const files = []; // archive names
        const groups = new Map(); // an image's group → its widths
        for await (const file of walk(out)) {
          const name = path.relative(out, file).split(path.sep).join("/");
          const kind = packKind(name, TOP_FOLDERS);
          if (kind === "image") {
            const group = shotGroup(`/${name}`);
            if (!group) throw new Error(`pack: an image outside the naming pattern: ${name}`);
            const [width, height] = webpSize(await readFile(file));
            groups.set(group, [...(groups.get(group) ?? []), { name, width, height }]);
          } else if (kind) files.push(name);
        }
        const shots = {};
        for (const [group, sizes] of groups) {
          const kept = pickShot(sizes);
          files.push(kept.name);
          shots[group] = `/${kept.name}`;
        }
        // One order whatever order the folders list in: the same files, the same archive.
        files.sort();

        // Every asset a page names must come from the archive: nothing else may load.
        const answers = new Set(files.map(addressOf));
        const missing = new Set();
        for (const name of files.filter((n) => n.endsWith(".html"))) {
          for (const url of namedAssets(await readFile(path.join(out, name), "utf8"))) if (!resolveInPack(url, answers, shots)) missing.add(url);
        }
        if (missing.size) throw new Error(`pack: pages name assets the archive lacks: ${[...missing].slice(0, 5).join(", ")}`);

        const archive = tar(await Promise.all(files.map(async (name) => ({ name, body: await readFile(path.join(out, name)) }))));
        const version = createHash("sha256").update(archive).digest("hex").slice(0, 12);
        const url = `/assets/pack.${version}.tar`;
        const [br, gz] = await Promise.all([
          promisify(brotliCompress)(archive, { params: { [zlib.BROTLI_PARAM_QUALITY]: 11, [zlib.BROTLI_PARAM_LGWIN]: 24, [zlib.BROTLI_PARAM_SIZE_HINT]: archive.length } }),
          promisify(gzip)(archive, { level: 9 }),
        ]);
        await Promise.all([writeFile(path.join(out, url), archive), writeFile(path.join(out, `${url}.br`), br), writeFile(path.join(out, `${url}.gz`), gz)]);

        // The worker: sw/sw.ts with the rules it shares with this file, bundled as one classic script.
        const result = await build({
          configFile: false,
          logLevel: "silent",
          build: { write: false, minify: true, target: "es2022", lib: { entry: fileURLToPath(new URL("../sw/sw.ts", import.meta.url)), formats: ["iife"], name: "sw" } },
        });
        const code = (Array.isArray(result) ? result[0] : result).output[0].code;
        const csp = cspOf(await readFile(CSP_FILE, "utf8").catch(() => "")) ?? CSP_FALLBACK;
        const headers = { "content-security-policy": csp, "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "strict-origin-when-cross-origin" };
        const manifest = { version, url, count: files.length, files: [...answers], shots };
        await writeFile(path.join(out, "sw.js"), `const PACK = ${JSON.stringify(manifest)};\nconst PAGE_HEADERS = ${JSON.stringify(headers)};\n${code}`);

        const mb = (n) => `${(n / 1048576).toFixed(2)} MB`;
        logger.info(`archive ${url}: ${files.length} files, ${mb(archive.length)} → ${mb(br.length)} brotli (${mb(gz.length)} gzip)`);
      },
    },
  };
}
