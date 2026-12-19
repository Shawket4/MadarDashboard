import { describe, expect, it } from "vitest";

import { isSelling } from "./selling";

describe("isSelling", () => {
  it("only a branch sells", () => {
    expect(isSelling({ kind: "branch" })).toBe(true);
    expect(isSelling({ kind: "warehouse" })).toBe(false);
    expect(isSelling({ kind: "factory" })).toBe(false);
  });
  it("a missing kind is a branch", () => {
    expect(isSelling({})).toBe(true);
    expect(isSelling({ kind: null })).toBe(true);
  });
});
