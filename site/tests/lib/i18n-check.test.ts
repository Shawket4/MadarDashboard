import { describe, expect, it } from "vitest";
import { keyPaths, parity, emptyStrings, leaves } from "@/lib/i18n-check";

describe("copy parity", () => {
  it("lists every leaf by its path", () => {
    expect(keyPaths({ a: { b: "x", c: ["y", { d: "z" }] }, e: 1 })).toEqual(["a.b", "a.c[0]", "a.c[1].d", "e"]);
  });
  it("finds a key one language has and the other lacks", () => {
    const en = { nav: { home: "Home", faq: "Questions" }, list: ["a", "b"] };
    expect(parity(en, { nav: { home: "الرئيسية", faq: "أسئلة" }, list: ["أ", "ب"] })).toEqual({ missing: [], extra: [] });
    expect(parity(en, { nav: { home: "الرئيسية" }, list: ["أ"] })).toEqual({ missing: ["list[1]", "nav.faq"], extra: [] });
    expect(parity(en, { nav: { home: "x", faq: "y", more: "z" }, list: ["أ", "ب"] })).toEqual({ missing: [], extra: ["nav.more"] });
  });
  it("finds an empty string, however deep", () => {
    expect(emptyStrings({ a: "x", b: { c: " ", d: ["ok", ""] } })).toEqual(["b.c", "b.d[1]"]);
    expect(emptyStrings({ a: "x" })).toEqual([]);
  });
  it("hands back every string with its path", () => {
    expect(leaves({ a: "x", b: { c: ["y"] }, n: 3 })).toEqual([["a", "x"], ["b.c[0]", "y"]]);
  });
});
