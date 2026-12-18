import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { actName, attemptKeys, newAttemptKey, useDialogAttemptKeys } from "./attempt-key";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("attemptKeys", () => {
  it("the same act keeps its key across tries; a different act gets its own", () => {
    const keys = attemptKeys();
    const a = keys.keyFor({ items: [1], branch: "b" });
    expect(a).toMatch(UUID);
    expect(keys.keyFor({ branch: "b", items: [1] })).toBe(a);
    const b = keys.keyFor({ items: [1, 2], branch: "b" });
    expect(b).not.toBe(a);
    // Back to the first basket: the try that may have gone through, so its key.
    expect(keys.keyFor({ items: [1], branch: "b" })).toBe(a);
  });

  it("a settled act's key is spent; reset forgets every pending one", () => {
    const keys = attemptKeys();
    const a = keys.keyFor("stamp");
    keys.settle("stamp");
    const a2 = keys.keyFor("stamp");
    expect(a2).not.toBe(a);
    const b = keys.keyFor(2);
    keys.reset();
    expect(keys.keyFor("stamp")).not.toBe(a2);
    expect(keys.keyFor(2)).not.toBe(b);
  });

  it("names an act the same way whatever order its fields were written in", () => {
    expect(actName({ a: 1, b: { d: 2, c: [3, { f: 1, e: 0 }] } })).toBe(actName({ b: { c: [3, { e: 0, f: 1 }], d: 2 }, a: 1 }));
    expect(actName("x")).toBe("x");
  });

  it("mints a v4 UUID even without crypto.randomUUID (the server parses the key as one)", () => {
    const real = crypto.randomUUID;
    try {
      Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true });
      expect(newAttemptKey()).toMatch(UUID);
    } finally {
      Object.defineProperty(crypto, "randomUUID", { value: real, configurable: true });
    }
  });
});

// Sweep T4: the dashboards' create and money dialogs send `client_ref`. One
// opening of a dialog is one form: Save pressed again in it, after an answer
// that never came, carries the same key; the next opening starts afresh.
describe("useDialogAttemptKeys", () => {
  it("keeps an act's key while the dialog stays open, and forgets it when it opens again", () => {
    const { result, rerender } = renderHook(({ open }) => useDialogAttemptKeys(open), { initialProps: { open: true } });
    const act = { employee_id: "e1", amount_piastres: 150000 };
    const first = result.current.keyFor(act);
    expect(first).toMatch(UUID);
    rerender({ open: true });
    expect(result.current.keyFor({ amount_piastres: 150000, employee_id: "e1" })).toBe(first);
    // Closed and opened again: a new form, a new key for the same figures.
    rerender({ open: false });
    rerender({ open: true });
    expect(result.current.keyFor(act)).not.toBe(first);
  });

  it("a saved act's key is spent: the same figures saved again are a second, deliberate act", () => {
    const { result } = renderHook(() => useDialogAttemptKeys(true));
    const act = { name: "Dairy Co" };
    const first = result.current.keyFor(act);
    result.current.settle(act);
    expect(result.current.keyFor(act)).not.toBe(first);
  });
});
