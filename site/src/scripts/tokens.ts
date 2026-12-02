// The motion tokens for scripts: the CSS variables of styles/tokens.css, read from the page,
// so a script and the styles cannot disagree. Change a value there, never here.
// tests/lib/tokens.test.ts fails if a name read here is missing from tokens.css.
import { parseTime } from "@/lib/math";

/** Every token a script reads. */
export const TOKEN_NAMES = ["--stagger", "--stagger-cap", "--dur-count", "--dur-wave", "--dur-hop"] as const;
type Name = (typeof TOKEN_NAMES)[number];

/** A token in seconds. A missing one is 0: the motion it times happens at once, never wrongly. */
export function readTokens(style: Pick<CSSStyleDeclaration, "getPropertyValue"> = getComputedStyle(document.documentElement)): Record<Name, number> {
  const out = {} as Record<Name, number>;
  for (const name of TOKEN_NAMES) {
    const value = parseTime(style.getPropertyValue(name));
    out[name] = Number.isNaN(value) ? 0 : value;
  }
  return out;
}
