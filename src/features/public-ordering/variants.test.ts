import { describe, expect, it } from "vitest";

import type { CatalogItem } from "./types";
import { itemVariants } from "./variants";

const option = (name: string, ar?: string) => ({ option_id: name, name, name_translations: ar ? { ar } : {}, price: 0 });
const group = (id: string, required: boolean, options: ReturnType<typeof option>[]) => ({
  group_id: id,
  name: id,
  name_translations: {},
  is_required: required,
  min_selections: required ? 1 : 0,
  selection_type: "single",
  options,
});
const item = (over: Record<string, unknown>): CatalogItem =>
  ({ id: "i", name: "Item", name_translations: {}, kind: "item", price: 7000, sizes: [], modifier_groups: [], optionals: [], allowed_addon_ids: [], ...over }) as never;

describe("the variants a menu card names", () => {
  it("a required choice: its options, in the reader's language", () => {
    const pepsi = item({ modifier_groups: [group("pepsi_type", true, [option("Regular", "عادي"), option("Diet", "دايت")])] });
    expect(itemVariants(pepsi, "en")).toEqual(["Regular", "Diet"]);
    expect(itemVariants(pepsi, "ar")).toEqual(["عادي", "دايت"]);
  });

  it("two or more sizes: the sizes, ahead of any required choice", () => {
    const coffee = item({
      sizes: [{ label: "Single", price: 13500 }, { label: "Double", price: 19000 }, { label: "Iced", price: 13500 }],
      modifier_groups: [group("milk", true, [option("Full fat"), option("Oat")])],
    });
    expect(itemVariants(coffee, "en")).toEqual(["Single", "Double", "Iced"]);
  });

  it("names nothing for optional extras, one size, one option, a dose or a combo", () => {
    expect(itemVariants(item({ modifier_groups: [group("extras", false, [option("Shot"), option("Syrup")])] }), "en")).toEqual([]);
    expect(itemVariants(item({ sizes: [{ label: "one_size", price: 7000 }] }), "en")).toEqual([]);
    expect(itemVariants(item({ sizes: [{ label: "Large", price: 7000 }] }), "en")).toEqual([]);
    expect(itemVariants(item({ modifier_groups: [group("only", true, [option("Classic")])] }), "en")).toEqual([]);
    const dosed = item({
      modifier_groups: [group("dose", true, [option("Espresso"), option("Decaf")])],
      pricing: { groups: [{ id: "dose", amount: { min: 0, max: 300 } }] },
    });
    expect(itemVariants(dosed, "en")).toEqual([]);
    expect(itemVariants(item({ kind: "combo", sizes: [{ label: "A", price: 1 }, { label: "B", price: 2 }] }), "en")).toEqual([]);
  });

  it("several required choices: the first", () => {
    const drink = item({
      modifier_groups: [group("type", true, [option("Classic"), option("White")]), group("ice", true, [option("Ice"), option("No ice")])],
    });
    expect(itemVariants(drink, "en")).toEqual(["Classic", "White"]);
  });
});
