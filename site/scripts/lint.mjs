// The site's own rules, checked (npm run check). See site/README.md, "Rules".
//  1. One clock: requestAnimationFrame only in src/scripts/ticker.ts.
//  2. One observer: IntersectionObserver only in src/scripts/seen.ts.
//  3. @keyframes only in styles/motion.css and styles/sections/crew.css.
//  4. No framework and no motion library: plain TypeScript and CSS.
//  5. What runs in the browser (src/scripts) never imports build-time modules (the Free
//     plan's switch reads the build's environment; the registry, the links and the copy
//     follow it), and only src/lib/flags.ts reads the environment.
//  6. Every token a script reads (src/scripts/tokens.ts) is defined in styles/tokens.css.
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const KEYFRAMES_OK = new Set(["styles/motion.css", "styles/sections/crew.css"]);
const BANNED = /\bfrom\s+["'](gsap|lenis|three|react|react-dom|preact|vue|svelte|solid-js|alpinejs|lit)(\/[^"']*)?["']/;
const BUILD_ONLY = /\bfrom\s+["']@\/(lib\/(flags|pages|site|schema|free-markers|agent|checks|routes|trusted)|i18n)(\.ts)?["']/;

async function* files(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (/\.(css|astro|ts|js|mjs)$/.test(e.name)) yield p;
  }
}

const problems = [];
for await (const file of files(src)) {
  const rel = path.relative(src, file).split(path.sep).join("/");
  const text = await readFile(file, "utf8");
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  if (rel !== "scripts/ticker.ts" && /\brequestAnimationFrame\s*\(/.test(code)) problems.push(`${rel}: requestAnimationFrame (subscribe to the one clock: onFrame in scripts/ticker.ts)`);
  if (rel !== "scripts/seen.ts" && /\bnew IntersectionObserver\b/.test(code)) problems.push(`${rel}: its own IntersectionObserver (use whenSeen or watchScreen from scripts/seen.ts)`);
  if (!KEYFRAMES_OK.has(rel) && /@keyframes\s/.test(code)) problems.push(`${rel}: @keyframes outside styles/motion.css and styles/sections/crew.css`);
  if (BANNED.test(code)) problems.push(`${rel}: imports ${BANNED.exec(code)[1]} (no framework and no motion library on this site)`);
  if (rel.startsWith("scripts/") && BUILD_ONLY.test(code)) problems.push(`${rel}: a browser script imports a build-time module (${BUILD_ONLY.exec(code)[0].replace(/^from\s+/, "")})`);
  if (rel !== "lib/flags.ts" && /\bprocess\.env\b/.test(code)) problems.push(`${rel}: reads the environment (only src/lib/flags.ts does)`);
}

const tokens = await readFile(path.join(src, "styles/tokens.css"), "utf8");
const names = /TOKEN_NAMES = \[([^\]]*)\]/.exec(await readFile(path.join(src, "scripts/tokens.ts"), "utf8"))?.[1] ?? "";
for (const [, name] of names.matchAll(/"(--[\w-]+)"/g)) if (!new RegExp(`${name}\\s*:`).test(tokens)) problems.push(`scripts/tokens.ts reads ${name}, which styles/tokens.css does not define`);

if (problems.length) {
  console.log(`✗ lint:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log("✓ lint: one clock, one observer, keyframes in their two files, no framework, browser scripts free of build-time modules, tokens defined");
