import { describe, expect, it } from "vitest";

import vectors from "@/lib/menu_order_vectors.json";
import { inItemOrder, inMenuOrder } from "./menu-order";

type Case = { name: string; locale: string; categories: { id: string; name: string }[]; expected: string[] };

describe("inMenuOrder (madar-catalog order, menu_order_vectors.json)", () => {
  it.each((vectors.categories as Case[]).map((c) => [c.name, c] as const))("%s", (_, c) => {
    expect(inMenuOrder(c.categories, c.locale).map((x) => x.id)).toEqual(c.expected);
  });

  it("keeps every field of the caller's categories", () => {
    const cats = [
      { id: "b", name: "B", display_order: 1, image_url: "x" },
      { id: "a", name: "A", display_order: 0, image_url: null },
    ];
    expect(inMenuOrder(cats, "en")).toEqual([cats[1], cats[0]]);
  });
});

type ItemCase = {
  name: string;
  locale: string;
  categories: { id: string; name: string }[];
  items: { id: string; name: string; category_id?: string | null }[];
  expected: string[];
};

describe("inItemOrder (madar-catalog order::item_order, menu_order_vectors.json)", () => {
  const cases = vectors.items as ItemCase[];

  it("has the items' cases", () => {
    expect(cases.length).toBeGreaterThanOrEqual(16);
  });

  it.each(cases.map((c) => [c.name, c] as const))("%s", (_, c) => {
    expect(inItemOrder(c.items, c.categories, c.locale).map((x) => x.id)).toEqual(c.expected);
  });

  it("does not depend on the order the rows arrive in", () => {
    for (const c of cases) {
      const got = inItemOrder([...c.items].reverse(), [...c.categories].reverse(), c.locale);
      expect(got.map((x) => x.id), c.name).toEqual(c.expected);
    }
  });

  it("takes the API's rows as they are, and hands the same objects back", () => {
    // What `GET /menu-items` and `GET /categories` send: more fields than the
    // rule reads, `null` where there is no category, a category switched off.
    const categories = [
      { id: "c-hot", name: "Hot", name_translations: { ar: "ساخن" }, display_order: 1, is_active: true, image_url: null },
      { id: "c-food", name: "Food", name_translations: {}, display_order: 0, is_active: true, image_url: "x" },
      { id: "c-old", name: "Old", name_translations: null, display_order: -3, is_active: false, image_url: null },
    ];
    const items = [
      { id: "i-latte", name: "Latte", name_translations: { ar: "لاتيه" }, category_id: "c-hot", base_price: 4500 },
      { id: "i-gift", name: "Gift card", name_translations: null, category_id: null, base_price: 100 },
      { id: "i-toast", name: "Toast", name_translations: {}, category_id: "c-food", base_price: 3000 },
      { id: "i-retro", name: "Retro shake", category_id: "c-old", base_price: 5000 },
      { id: "i-americano", name: "Americano", name_translations: { ar: "أمريكانو" }, category_id: "c-hot", base_price: 4000 },
    ];
    const got = inItemOrder(items, categories, "en");
    // Food (0), Hot (1): Americano, Latte; then what holds no place, by name.
    expect(got.map((x) => x.id)).toEqual(["i-toast", "i-americano", "i-latte", "i-gift", "i-retro"]);
    expect(got[0]).toBe(items[2]);
    expect(got).toHaveLength(items.length);
  });

  it("with no categories yet, is A to Z", () => {
    const items = [
      { id: "b", name: "Mocha", category_id: "c-1" },
      { id: "a", name: "Americano", category_id: "c-2" },
    ];
    expect(inItemOrder(items, [], "en").map((x) => x.name)).toEqual(["Americano", "Mocha"]);
    expect(inItemOrder([], [], "en")).toEqual([]);
  });
});
