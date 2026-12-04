// @vitest-environment node
/**
 * A combined category shows on the POS and nowhere a customer looks: not the
 * public menu, not ordering, not a shop's site, not loyalty or reservations.
 * So no public bundle may carry this feature or ask the rule about it.
 *
 * Two walks, by reading the code:
 * - every file a customer bundle's entry reaches through its imports (lazy ones too);
 * - every file of the public feature folders, the public entries and
 *   `shared/`, reached or not.
 * None of them is a file of this feature, and none calls a `combined_*` rule
 * or the till's `category_row`. The public rules package does not even export
 * them.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "../../../..");
const SRC = join(ROOT, "src");
const rel = (file: string) => relative(ROOT, file).replaceAll("\\", "/");

/** The customer bundles' entries (order.html, loyalty.html, reservations.html). */
const PUBLIC_ENTRIES = ["src/order/main.tsx", "src/loyalty/main.tsx", "src/reservations/main.tsx"];
/**
 * Rewards by Madar (rewards.html) is the owner's own product, signed in, on
 * the public host. It shares the dashboard's prefetch registry, which names
 * every dashboard route's reads, so it reaches this feature's `queries.ts` (as
 * it reaches Menu › Items') and nothing else of it.
 */
const REWARDS_ENTRY = "src/rewards-app/main.tsx";
/** Code that only customer pages (or the site) use. */
const PUBLIC_FOLDERS = ["src/features/public-ordering", "src/features/public-shell", "src/order", "src/loyalty", "src/reservations", "shared"];

const FEATURE = /^src\/features\/menu\/combined\//;
const RULE_CALL = /\b(combined_listed|combined_shown|category_row)\b/;
/** The vendored wasm packages are not app code: which rules a bundle holds is checked on the public package itself. */
const WASM = /^src\/lib\/rules\/wasm\//;

const isCode = (file: string) => /\.(ts|tsx|mts|js|mjs)$/.test(file) && !/\.test\.tsx?$/.test(file) && !/\.d\.ts$/.test(file);

function filesUnder(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) filesUnder(path, out);
    else if (isCode(path)) out.push(path);
  }
  return out;
}

/** The file an import specifier names, if it is one of ours. */
function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith("@/")
    ? join(SRC, spec.slice(2))
    : spec.startsWith("@shared/")
      ? join(ROOT, "shared", spec.slice(8))
      : spec.startsWith(".")
        ? resolve(dirname(from), spec)
        : null;
  if (!base) return null; // a package
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx"), base.replace(/\.js$/, ".ts")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

/** Every module a file imports at run time (`import type` and `export type` carry no code). */
function importsOf(file: string): string[] {
  const src = readFileSync(file, "utf8");
  const specs: string[] = [];
  const statements = /\b(?:import|export)\s+(type\s+)?[^"';]*?\bfrom\s*["']([^"']+)["']|\bimport\s*["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = statements.exec(src))) {
    if (m[1]) continue;
    specs.push(m[2] ?? m[3] ?? m[4]);
  }
  return specs;
}

/** Everything `entry` reaches, itself included. */
function reachedFrom(entry: string): Set<string> {
  const seen = new Set<string>();
  const queue = [join(ROOT, entry)];
  while (queue.length) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    if (!isCode(file) || WASM.test(rel(file))) continue;
    for (const spec of importsOf(file)) {
      const target = resolveImport(file, spec);
      if (target) queue.push(target);
    }
  }
  return seen;
}

const offences = (files: Iterable<string>): string[] => {
  const out: string[] = [];
  for (const file of files) {
    const path = rel(file);
    if (FEATURE.test(path)) out.push(`${path}: a file of the combined categories feature`);
    else if (isCode(file) && !WASM.test(path) && RULE_CALL.test(readFileSync(file, "utf8"))) out.push(`${path}: names a combined category rule`);
  }
  return out;
};

describe("combined categories stay out of every public bundle", () => {
  it.each(PUBLIC_ENTRIES)("%s reaches nothing of the feature", (entry) => {
    const reached = reachedFrom(entry);
    // The walk found the bundle (a broken resolver would pass by reaching nothing).
    expect(reached.size).toBeGreaterThan(20);
    expect(offences(reached)).toEqual([]);
  });

  it("Rewards by Madar reaches the feature's prefetch reads only: no page, no dialog, no rule", () => {
    const reached = reachedFrom(REWARDS_ENTRY);
    expect(reached.size).toBeGreaterThan(20);
    expect(offences(reached)).toEqual(["src/features/menu/combined/queries.ts: a file of the combined categories feature"]);
  });

  it.each(PUBLIC_FOLDERS)("%s holds nothing of the feature", (folder) => {
    const files = filesUnder(join(ROOT, folder));
    expect(files.length).toBeGreaterThan(0);
    expect(offences(files)).toEqual([]);
  });

  it("the walk does see the feature from the dashboard's own entry", () => {
    // The same walk from the dashboard reaches the page (through the route tree), so a clean answer above means something.
    const reached = [...reachedFrom("src/main.tsx")].map(rel);
    expect(reached).toContain("src/features/menu/combined/combined-categories-page.tsx");
    expect(reached).toContain("src/features/menu/combined/rule.ts");
  });

  it("the public rules package exports no combined category rule", () => {
    const dts = readFileSync(join(SRC, "lib/rules/wasm/public/madar_web.d.ts"), "utf8");
    expect(dts).not.toMatch(/export function (combined_\w+|category_row)\b/);
    // The dashboard's package does.
    expect(readFileSync(join(SRC, "lib/rules/wasm/full/madar_web.d.ts"), "utf8")).toMatch(/export function combined_shown\b/);
  });
});
