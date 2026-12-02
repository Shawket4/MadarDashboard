/**
 * Checks on the copy (src/i18n): every key one language has, the other has; nothing is
 * empty. TypeScript already holds Arabic to English's shape for the hand-built pages; this
 * also covers arrays' lengths and the data pages, and the build's checks use it
 * (scripts/verify.mjs) so a missing line fails with its path. Pure, no imports.
 */
type Tree = unknown;

function walk(node: Tree, path: string, visit: (path: string, value: unknown) => void) {
  if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}[${i}]`, visit));
  else if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k, visit);
  else visit(path, node);
}

/** Every leaf's path: "pricing.plans[0].name". */
export function keyPaths(tree: Tree): string[] {
  const out: string[] = [];
  walk(tree, "", (p) => out.push(p));
  return out;
}

/** Every string with its path. */
export function leaves(tree: Tree): [string, string][] {
  const out: [string, string][] = [];
  walk(tree, "", (p, v) => {
    if (typeof v === "string") out.push([p, v]);
  });
  return out;
}

/** What `other` lacks that `base` has (missing), and has that `base` lacks (extra), sorted. */
export function parity(base: Tree, other: Tree): { missing: string[]; extra: string[] } {
  const a = new Set(keyPaths(base));
  const b = new Set(keyPaths(other));
  return { missing: [...a].filter((k) => !b.has(k)).sort(), extra: [...b].filter((k) => !a.has(k)).sort() };
}

/** The paths of strings that are empty or only spaces. */
export const emptyStrings = (tree: Tree): string[] => leaves(tree).filter(([, v]) => !v.trim()).map(([p]) => p);
