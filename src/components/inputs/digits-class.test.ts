/**
 * The class of WEB-U8: a box that keeps "digits only" with `\D` or `[^0-9…]` drops every Arabic-Indic digit
 * an Arabic keyboard types (`\d` is ASCII in JavaScript), so the field empties: a limit saved as "no limit",
 * a PIN that never fills, an OTP a customer cannot enter. Every such filter in `src/` reads the text through
 * `latinDigits` on the same line, or is listed here with the reason it never sees typed text.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(import.meta.dirname, "../..");
const STRIP = /\.replace\(\s*\/(?:\\D|\[\^0-9[^\]]*\])\/g/;

/** "file: what the line holds" → why it never sees text a person typed in Arabic-Indic digits. */
const NOT_TYPED_TEXT: Record<string, string> = {
  "lib/sentry-scrub.ts: raw.replace": "scrubs phone-shaped runs out of error reports; not an input",
  "features/public-shell/guest.ts: phoneHint.replace": "the server's masked phone hint",
  "components/inputs/national-phone.ts: t.replace": "`t` is latinDigits(raw), the line above",
  "components/inputs/national-phone.ts: typed.replace": "`typed` is latinDigits(raw), the line above",
};

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "generated" ? [] : files(p);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

describe("digit filters read Arabic-Indic digits (WEB-U8 class)", () => {
  it("every digits-only filter goes through latinDigits, or says why it needn't", () => {
    const bad: string[] = [];
    const seen = new Set<string>();
    for (const f of files(SRC)) {
      const rel = relative(SRC, f);
      readFileSync(f, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (!STRIP.test(line) || line.includes("latinDigits(")) return;
          const key = Object.keys(NOT_TYPED_TEXT).find((k) => {
            const [file, what] = k.split(": ");
            return file === rel && line.includes(what);
          });
          if (key) seen.add(key);
          else bad.push(`${rel}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(bad).toEqual([]);
    expect(Object.keys(NOT_TYPED_TEXT).filter((k) => !seen.has(k))).toEqual([]);
  });
});
