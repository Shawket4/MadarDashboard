#!/usr/bin/env node
/**
 * The desktop and Android apps (the Tauri shell) call the API at its own origin
 * (sweep ADMW-W2-1): in the shell the page is the app's bundle, so the web
 * build's same-origin `/api` would ask the app's files and nobody could sign in.
 *
 *   node scripts/check-shell-api.mjs [dist] [origin]
 *
 * Reads the API base Vite baked into `dist/assets/*.js` (the `import.meta.env`
 * object: `VITE_API_URL:"…"`) and exits 1 unless it is `origin` everywhere
 * (default: `$VITE_API_URL`, which must itself be an absolute https origin).
 * The release workflow runs it on the shell's build.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Every API base baked into one script, whatever quotes the minifier chose. */
export function bakedApiBases(js) {
  return [...js.matchAll(/\bVITE_API_URL:\s*(["'`])([^"'`]*)\1/g)].map((m) => m[2]);
}

/** The bases baked into a build's scripts, or a reason it is not the shell's. */
export function checkShellDist(dist, origin) {
  if (!/^https:\/\/[^/]+$/.test(origin ?? "")) return { ok: false, why: `the API origin to expect is not an https origin: ${origin ?? "(unset)"}` };
  const dir = path.join(dist, "assets");
  let names;
  try {
    names = readdirSync(dir).filter((n) => n.endsWith(".js"));
  } catch {
    return { ok: false, why: `no built scripts in ${dir}` };
  }
  const bases = new Set(names.flatMap((n) => bakedApiBases(readFileSync(path.join(dir, n), "utf8"))));
  if (bases.size === 0) return { ok: false, why: `no VITE_API_URL baked into ${dir}` };
  const wrong = [...bases].filter((b) => b !== origin);
  if (wrong.length) return { ok: false, why: `the bundle calls ${wrong.join(", ")}, not ${origin}` };
  return { ok: true, why: `the bundle calls ${origin}` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = path.resolve(process.argv[2] ?? "dist");
  const res = checkShellDist(dist, process.argv[3] ?? process.env.VITE_API_URL);
  console.log(`check-shell-api: ${res.why}`);
  if (!res.ok) {
    console.error("check-shell-api: build the shell with VITE_API_URL=https://api.madar-pos.cloud (see release.yml).");
    process.exit(1);
  }
}
