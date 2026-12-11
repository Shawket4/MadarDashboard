// @vitest-environment node
/**
 * A public bundle fetches only what its Content-Security-Policy lets it fetch.
 *
 * The public pages (order, reservations, loyalty, rewards) go out under
 * `deploy/nginx/madar-csp-public.conf`, whose `connect-src` is 'self' plus a few
 * named origins. A `fetch` to any other origin is refused by the browser, and
 * a `catch {}` around it hides that: the delivery map's address search fetched
 * nominatim.openstreetmap.org and, under the policy, never listed a single
 * address (sweep WEB-6).
 *
 * This follows the imports from each public entry (`src/<bundle>/main.tsx`,
 * static and dynamic), finds every `fetch(…)` whose URL starts with a written
 * `http(s)://` origin (a literal, a template, `"https://…" + …`, or a const
 * holding one), and asks that origin to be in the public `connect-src`. The API
 * is reached through the host's own `/api/` ('self'), so it never shows here.
 * A new outside origin goes into the snippet with its reason (CLAUDE.md,
 * "Content-Security-Policy").
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");
const ENTRIES = ["src/order/main.tsx", "src/reservations/main.tsx", "src/loyalty/main.tsx", "src/rewards-app/main.tsx"];

const connectSrc = (): string[] => {
  const policy = readFileSync(join(ROOT, "deploy/nginx/madar-csp-public.conf"), "utf8").match(
    /add_header Content-Security-Policy "([^"]*)"/,
  )?.[1];
  const directive = policy?.split(";").map((d) => d.trim()).find((d) => d.startsWith("connect-src "));
  return directive ? directive.split(/\s+/).slice(1) : [];
};

function resolve(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = join(ROOT, "src", spec.slice(2));
  else if (spec.startsWith("@shared/")) base = join(ROOT, "shared", spec.slice(8));
  else if (spec.startsWith(".")) base = join(dirname(from), spec);
  else return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (existsSync(c) && statSync(c).isFile() && /\.tsx?$/.test(c)) return c;
  }
  return null;
}

const parse = (file: string) =>
  ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

/** The written start of a URL expression, when the code spells one out. */
function urlHead(e: ts.Expression, sf: ts.SourceFile, seen = new Set<string>()): string | null {
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text;
  if (ts.isTemplateExpression(e)) return e.head.text;
  if (ts.isParenthesizedExpression(e)) return urlHead(e.expression, sf, seen);
  if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.PlusToken) return urlHead(e.left, sf, seen);
  if (ts.isIdentifier(e) && !seen.has(e.text)) {
    seen.add(e.text);
    let init: ts.Expression | undefined;
    const find = (n: ts.Node) => {
      if (!init && ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === e.text && n.initializer) init = n.initializer;
      ts.forEachChild(n, find);
    };
    find(sf);
    return init ? urlHead(init, sf, seen) : null;
  }
  return null;
}

/** Every file a public bundle can load, with the absolute origins it fetches. */
function walkBundles(): { files: Set<string>; fetched: { file: string; origin: string }[] } {
  const files = new Set<string>();
  const fetched: { file: string; origin: string }[] = [];
  const queue = ENTRIES.map((e) => join(ROOT, e));
  while (queue.length) {
    const file = queue.pop()!;
    if (files.has(file)) continue;
    files.add(file);
    const sf = parse(file);
    const visit = (n: ts.Node) => {
      let spec: string | undefined;
      if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
        spec = n.moduleSpecifier.text;
      } else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) {
        spec = n.arguments[0].text;
      }
      if (spec) {
        const next = resolve(file, spec);
        if (next) queue.push(next);
      }
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "fetch" && n.arguments[0]) {
        const head = urlHead(n.arguments[0], sf);
        const m = head?.match(/^(https?:\/\/[^/?#]+)/);
        if (m) fetched.push({ file: relative(ROOT, file), origin: m[1] });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return { files, fetched };
}

describe("public bundles fetch only origins their CSP allows", () => {
  const { files, fetched } = walkBundles();

  it("walks the bundles (the delivery map is in the order bundle)", () => {
    const rel = [...files].map((f) => relative(ROOT, f));
    expect(rel).toContain("src/features/public-ordering/components/delivery-map.tsx");
    expect(rel).toContain("src/features/reservations/reserve-page.tsx");
  });

  it("every written origin a public page fetches is in the public connect-src", () => {
    const allowed = new Set(connectSrc());
    expect(allowed.has("'self'")).toBe(true);
    const refused = fetched.filter((f) => !allowed.has(f.origin)).map((f) => `${f.file}: ${f.origin}`);
    expect(refused).toEqual([]);
  });
});
