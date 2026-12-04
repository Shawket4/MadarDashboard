// @vitest-environment node
/**
 * The page's rule wrapper against madar-shared's wasm: a small case written
 * out by hand, as the API sends it (nulls and all), and, where a madar-shared
 * checkout sits beside this one (or MADAR_SHARED_DIR names one), the rule's
 * own vectors. No copy of the vectors is kept here.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { branchListedCombined, inTillOrder, listedCombined, tillCombined } from "./rule";

const ORG = "org-1";
const row = (over: Record<string, unknown>) => ({
  org_id: ORG,
  branch_id: null,
  name_translations: {},
  display_order: 0,
  image_catalog_key: null,
  category_ids: [],
  hidden_branch_ids: [],
  created_at: "2026-12-04T08:00:00Z",
  updated_at: "2026-12-04T08:00:00Z",
  ...over,
});

// As `GET /combined-categories` answers: not in the manager's order.
const ALL = [
  row({ id: "k-desserts", name: "Desserts", display_order: 1, category_ids: ["cakes"], hidden_branch_ids: ["zamalek"] }),
  row({ id: "k-zamalek", name: "Zamalek specials", branch_id: "zamalek", category_ids: ["tea"] }),
  row({ id: "k-drinks", name: "Drinks", name_translations: { ar: "مشروبات" }, category_ids: ["hot", "iced", "tea"] }),
  row({ id: "k-maadi", name: "Maadi breakfast", branch_id: "maadi", category_ids: ["cakes"] }),
  row({ id: "k-empty", name: "Seasonal", display_order: 2, category_ids: ["off"] }),
] as never[] as { id: string; name: string }[];

const cat = (id: string, name: string, over: Record<string, unknown> = {}) => ({
  id,
  name,
  name_translations: {},
  is_active: true,
  deleted_at: null,
  resolved_image: { source: "none" },
  ...over,
});
const CATEGORIES = [
  cat("hot", "Hot coffee", { name_translations: { ar: "قهوة ساخنة" } }),
  cat("iced", "Iced coffee"),
  cat("tea", "Tea"),
  cat("cakes", "Cakes"),
  cat("off", "Old menu", { is_active: false }),
];
const item = (id: string, category_id: string | null, over: Record<string, unknown> = {}) => ({ id, category_id, is_active: true, deleted_at: null, ...over });
const ITEMS = [
  item("latte", "hot"),
  item("espresso", "hot"),
  item("cold-brew", "iced", { is_active: false }),
  item("mint-tea", "tea"),
  item("cheesecake", "cakes"),
  item("loose", null),
  item("fossil", "off"),
];

const ids = (rows: { combined: { id: string } }[]) => rows.map((r) => r.combined.id);

describe("the list a manager sees", () => {
  it("is the organisation's own, in the manager's order, with no branch", () => {
    const listed = listedCombined(ALL, null, "en");
    expect(ids(listed)).toEqual(["k-drinks", "k-desserts", "k-empty"]);
    expect(listed.every((l) => !l.hidden)).toBe(true);
  });

  it("is the organisation's (flagged where the branch hides one) and then the branch's own", () => {
    const { fromOrganisation, own } = branchListedCombined(ALL, "zamalek", "en");
    expect(fromOrganisation.map((l) => [l.combined.id, l.hidden])).toEqual([
      ["k-drinks", false],
      ["k-desserts", true],
      ["k-empty", false],
    ]);
    // Another branch's own is never in it.
    expect(ids(own)).toEqual(["k-zamalek"]);
    expect(ids(branchListedCombined(ALL, "maadi", "en").own)).toEqual(["k-maadi"]);
    expect(branchListedCombined(ALL, "maadi", "en").fromOrganisation.some((l) => l.hidden)).toBe(false);
  });
});

describe("what a till shows", () => {
  it("lays each one out by member category, and leaves out what cannot be sold", () => {
    const shown = tillCombined(ALL, null, CATEGORIES as never, ITEMS as never, "en");
    // Seasonal's only member is off: a till does not show it at all.
    expect(shown.map((s) => s.id)).toEqual(["k-drinks", "k-desserts"]);
    // Iced coffee has no item on sale, so it is no section.
    expect(shown[0].sections).toEqual([
      { category_id: "hot", name: "Hot coffee", item_ids: ["latte", "espresso"] },
      { category_id: "tea", name: "Tea", item_ids: ["mint-tea"] },
    ]);
    expect(shown[1].sections.map((s) => [s.category_id, s.item_ids.length])).toEqual([["cakes", 1]]);
  });

  it("names it and its sections for the reader", () => {
    const [drinks] = tillCombined(ALL, null, CATEGORIES as never, ITEMS as never, "ar");
    expect(drinks.name).toBe("مشروبات");
    expect(drinks.sections[0].name).toBe("قهوة ساخنة");
  });

  it("drops what the branch hides and adds the branch's own", () => {
    const shown = tillCombined(ALL, "zamalek", CATEGORIES as never, ITEMS as never, "en");
    expect(shown.map((s) => s.id)).toEqual(["k-drinks", "k-zamalek"]);
  });

  it("draws the manager's pick, else a match of the name, else a member's picture", () => {
    const picked = [row({ id: "k", name: "Anything", image_catalog_key: "desserts", category_ids: ["cakes"] })] as never[];
    expect(tillCombined(picked, null, CATEGORIES as never, ITEMS as never, "en")[0].picture).toMatchObject({ source: "override_catalog", catalog_key: "desserts" });

    const [drinks] = tillCombined(ALL, null, CATEGORIES as never, ITEMS as never, "en");
    expect(drinks.picture).toMatchObject({ source: "matched", catalog_key: "drinks" });

    const withPhoto = CATEGORIES.map((c) => (c.id === "cakes" ? { ...c, resolved_image: { source: "item", url: "https://api.test/cake.webp" } } : c));
    const unnamed = [row({ id: "k", name: "Zzz", category_ids: ["cakes"] })] as never[];
    expect(tillCombined(unnamed, null, withPhoto as never, ITEMS as never, "en")[0].picture).toMatchObject({ source: "category", category_id: "cakes" });
    // A member whose picture this build cannot draw lends none.
    expect(tillCombined(unnamed, null, CATEGORIES as never, ITEMS as never, "en")[0].picture.source).toBe("none");
  });
});

it("orders the menu's categories as the POS does", () => {
  const cats = [
    { id: "b", name: "Tea", display_order: 1 },
    { id: "a", name: "Coffee", display_order: 0 },
  ];
  expect(inTillOrder(cats, "en").map((c) => c.id)).toEqual(["a", "b"]);
});

// ── The rule's own vectors, where madar-shared is at hand ──────────────────

const checkout = process.env.MADAR_SHARED_DIR ?? resolve(__dirname, "../../../../../madar-shared");
const vectorsPath = resolve(checkout, "crates/madar-catalog/vectors/combined_category_vectors.json");

interface Vectors {
  listed: { name: string; locale: string; branch: string | null; combined: { id: string; name: string }[]; expected: [string, boolean][] }[];
  shown: { name: string; locale: string; branch: string | null; combined: { id: string; name: string }[]; categories: never[]; items: never[]; expected: unknown[] }[];
}

describe.skipIf(!existsSync(vectorsPath))("madar-shared's combined category vectors", () => {
  const vectors = existsSync(vectorsPath) ? (JSON.parse(readFileSync(vectorsPath, "utf8")) as Vectors) : { listed: [], shown: [] };

  it.each(vectors.listed.map((v) => [v.name, v] as const))("listed: %s", (_name, v) => {
    expect(listedCombined(v.combined, v.branch, v.locale).map((l) => [l.combined.id, l.hidden])).toEqual(v.expected);
  });

  it.each(vectors.shown.map((v) => [v.name, v] as const))("shown: %s", (_name, v) => {
    const got = rulesShown(v);
    expect(got).toEqual(v.expected);
  });
});

/** The vectors say `has_picture` themselves; the wrapper derives it from `resolved_image`. */
function rulesShown(v: Vectors["shown"][number]) {
  const categories = (v.categories as { has_picture?: boolean }[]).map((c) => ({
    ...c,
    resolved_image: c.has_picture ? { source: "item", url: "https://api.test/p.webp" } : { source: "none" },
  }));
  // wasm answers `undefined` where the vectors write `null`.
  return JSON.parse(JSON.stringify(tillCombined(v.combined, v.branch, categories as never, v.items, v.locale), (_k, val: unknown) => (val === undefined ? null : val))) as unknown[];
}
