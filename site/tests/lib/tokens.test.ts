import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { contrast } from "@/lib/contrast";
import { TOKEN_NAMES } from "@/scripts/tokens";
import { parseTime } from "@/lib/math";

const css = readFileSync(fileURLToPath(new URL("../../src/styles/tokens.css", import.meta.url)), "utf8");
const colour = (name: string) => new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`).exec(css)?.[1] ?? "";

describe("the tokens", () => {
  it("define every motion token a script reads, as a time", () => {
    for (const name of TOKEN_NAMES) {
      const value = new RegExp(`${name}:\\s*([^;]+);`).exec(css)?.[1] ?? "";
      expect(parseTime(value), `${name}: ${value}`).not.toBeNaN();
    }
  });
  it("keep the palette readable: text 4.5:1 or better on its ground", () => {
    for (const [text, ground, least] of [
      ["ink", "paper", 7], ["ink", "surface", 7], ["ink", "white", 7], ["paper", "ink", 7],
      ["muted", "paper", 4.5], ["muted", "surface", 4.5], ["muted", "white", 4.5], ["muted-ink", "ink", 4.5], ["muted-ink", "ink-2", 4.5],
      ["teal", "paper", 4.5], ["teal", "white", 4.5], ["teal", "tint", 4.5], ["teal-light", "ink", 4.5], ["teal-light", "ink-2", 4.5],
    ] as const) {
      expect(contrast(colour(text), colour(ground)), `${text} on ${ground}`).toBeGreaterThanOrEqual(least);
    }
  });
  it("keep the focus ring visible on every ground (3:1)", () => {
    for (const ground of ["paper", "surface", "white", "ink", "ink-2"]) expect(contrast(colour("teal-light"), colour(ground)), ground).toBeGreaterThanOrEqual(3);
  });
});
