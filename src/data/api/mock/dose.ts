/**
 * Choice groups and the dose under `dev:mock`: an in-memory store, so the
 * Choice groups page, the group editor's "Sold as an amount" and the Menu
 * Studio's per-size starting amounts can be driven without a backend. A reload
 * re-seeds it.
 *
 * Like the server: saving a rule makes the group one that adds ingredients, a
 * swap group is refused (409 `DOSE_GROUP_SWAPS`), switching a dose off deletes
 * its per-size amounts, a rule whose numbers do not hold together or an amount
 * outside it is a 400 `DOSE_RULE_INVALID`, and a change of rule drops the
 * per-size amounts that no longer fit. "Deducted twice" is true when the
 * item's own recipe holds coffee, which every seeded drink's does.
 *
 * Not mocked: attaching and detaching (`PUT /menu-items/{id}/modifier-groups`);
 * the seeded attachments stand.
 */
import { http, HttpResponse } from "msw";

import type { GroupAmount, GroupOptionOut, GroupOut, ItemDose, ModifierGroupOut } from "@/data/api/generated/models";

import { MOCK_ORG_ID } from "./data";

const option = (id: string, name: string, sort: number, over: Partial<GroupOptionOut> = {}): GroupOptionOut => ({
  id,
  name,
  name_translations: {},
  price: 0,
  is_active: true,
  is_default: false,
  sort,
  recipe: [],
  ...over,
});
const group = (id: string, name: string, ar: string, sort: number, over: Partial<GroupOut>): GroupOut => ({
  id,
  org_id: MOCK_ORG_ID,
  name,
  name_translations: { ar },
  selection_type: "multi",
  min_selections: 0,
  max_selections: null,
  is_required: false,
  sort,
  is_active: true,
  legacy_addon_type: "extra",
  effect: "adds",
  options: [],
  ...over,
});

const groups: GroupOut[] = [
  group("grp_dose", "Coffee dose", "جرعة القهوة", 0, {
    legacy_addon_type: "coffee_dose",
    amount: { min: 0, max: 22, step: 0.5, default: 18, decimals: 1, unit: "g" },
    options: [
      option("opt_dose_coffee", "Coffee", 0, {
        price: 200,
        recipe: [{ ingredient_id: "ing_coffee", ingredient_name: "Espresso Beans", quantity: 0.001, usable_quantity: 0.001, unit: "kg" }],
      }),
    ],
  }),
  group("grp_extras", "Extras", "إضافات", 1, {
    options: [option("opt_extra_shot", "Extra shot", 0, { price: 1500 }), option("opt_whipped", "Whipped cream", 1, { price: 1000 })],
  }),
  group("grp_milk", "Milk", "الحليب", 2, {
    selection_type: "single",
    min_selections: 1,
    max_selections: 1,
    is_required: true,
    legacy_addon_type: "milk_type",
    effect: "swaps",
    swap_category_slug: "milk",
    options: [option("opt_milk_whole", "Whole", 0, { is_default: true, replaces_ingredient_id: "ing_milk" })],
  }),
];

/** Which items offer which groups, and each dose group's starting amount per size there. */
const attached: Record<string, string[]> = { mi_latte: ["grp_dose", "grp_extras"], mi_espresso: ["grp_dose"] };
const bySize = new Map<string, Record<string, number>>([["mi_latte:grp_dose", { Regular: 16, Large: 20.5 }]]);
/** The most each size may be dialled to there, where it has a ceiling of its own. */
const maxBySize = new Map<string, Record<string, number>>([["mi_latte:grp_dose", { Regular: 18 }]]);

const find = (gid: string) => groups.find((g) => g.id === gid);
const fits = (n: number, places: number) => Math.abs(n * 10 ** places - Math.round(n * 10 ** places)) < 1e-6;
const inRule = (n: number, r: GroupAmount) => n >= (r.min ?? 0) && n <= r.max && fits(n, r.decimals ?? 0);
const refuse = (status: number, code: string, error: string) => HttpResponse.json({ code, error }, { status });
const notFound = () => HttpResponse.json({ error: "Not found: Modifier group not found" }, { status: 404 });

/** The attached groups of a mock item, as the Studio aggregate carries them. */
export const mockStudioGroups = (itemId: string): ModifierGroupOut[] =>
  (attached[itemId] ?? []).flatMap((gid, sort) => {
    const g = find(gid);
    if (!g) return [];
    return [
      {
        attachment_id: `att_${itemId}_${gid}`,
        group_id: g.id,
        name: g.name,
        name_translations: g.name_translations,
        selection_type: g.selection_type,
        legacy_addon_type: g.legacy_addon_type,
        min: g.min_selections,
        max: g.max_selections,
        is_required: g.is_required,
        sort,
        options: g.options.map((o) => ({
          id: o.id,
          name: o.name,
          price: o.price,
          is_active: o.is_active,
          is_default: o.is_default,
          included: true,
          replaces_ingredient_id: o.replaces_ingredient_id,
          cost_piastres: null,
          cost_incomplete: true,
          recipe: [],
        })),
      },
    ];
  });

const dosesOf = (itemId: string): ItemDose[] =>
  (attached[itemId] ?? []).flatMap((gid) => {
    const g = find(gid);
    if (!g?.amount) return [];
    const sells = g.options.find((o) => o.is_active);
    return [
      {
        group_id: g.id,
        group_name: g.name,
        option_id: sells?.id ?? null,
        option_name: sells?.name ?? null,
        rule: g.amount,
        by_size: bySize.get(`${itemId}:${gid}`) ?? {},
        max_by_size: maxBySize.get(`${itemId}:${gid}`) ?? {},
        // Every seeded drink's own recipe holds its coffee.
        doubles_up: !!sells,
      },
    ];
  });

export const doseHandlers = [
  http.get("*/modifier-groups", ({ request }) => {
    const all = new URL(request.url).searchParams.get("include_inactive") === "true";
    return HttpResponse.json(groups.filter((g) => all || g.is_active));
  }),
  http.get("*/modifier-groups/:gid/usage", ({ params }) =>
    HttpResponse.json(
      Object.entries(attached)
        .filter(([, gids]) => gids.includes(String(params.gid)))
        .map(([item_id]) => ({
          item_id,
          item_name: item_id === "mi_latte" ? "Latte" : "Espresso",
          item_is_active: true,
          is_required: false,
          min_selections: 0,
          included_option_count: find(String(params.gid))?.options.length ?? 0,
          warnings: [],
        })),
    ),
  ),
  http.put("*/modifier-groups/:gid/amount", async ({ params, request }) => {
    const g = find(String(params.gid));
    if (!g) return notFound();
    const body = (await request.json()) as GroupAmount;
    const rule: GroupAmount = { ...body, min: body.min ?? 0, step: body.step ?? 1, decimals: body.decimals ?? 0, unit: body.unit?.trim() || null };
    const places = rule.decimals ?? 0;
    const numbers = [rule.min ?? 0, rule.max, rule.step ?? 1, rule.default];
    const holds =
      (places === 0 || places === 1) &&
      numbers.every((n) => Number.isFinite(n) && fits(n, places)) &&
      (rule.min ?? 0) >= 0 &&
      rule.max >= (rule.min ?? 0) &&
      (rule.step ?? 1) > 0 &&
      rule.default >= (rule.min ?? 0) &&
      rule.default <= rule.max;
    if (!holds) return refuse(400, "DOSE_RULE_INVALID", "The dose's numbers do not hold together");
    if (g.effect === "swaps") return refuse(409, "DOSE_GROUP_SWAPS", "A group that swaps an ingredient cannot be a dose");
    g.amount = rule;
    g.effect = "adds";
    // Per-size amounts that no longer fit the rule go: those sizes start at the default.
    for (const [key, amounts] of bySize) {
      if (key.endsWith(`:${g.id}`)) bySize.set(key, Object.fromEntries(Object.entries(amounts).filter(([, n]) => inRule(n, rule))));
    }
    for (const [key, ceilings] of maxBySize) {
      if (key.endsWith(`:${g.id}`)) maxBySize.set(key, Object.fromEntries(Object.entries(ceilings).filter(([, n]) => inRule(n, rule))));
    }
    return HttpResponse.json(rule);
  }),
  http.delete("*/modifier-groups/:gid/amount", ({ params }) => {
    const g = find(String(params.gid));
    if (!g) return notFound();
    g.amount = null;
    for (const key of [...bySize.keys()]) if (key.endsWith(`:${g.id}`)) bySize.delete(key);
    for (const key of [...maxBySize.keys()]) if (key.endsWith(`:${g.id}`)) maxBySize.delete(key);
    return new HttpResponse(null, { status: 204 });
  }),
  http.patch("*/modifier-groups/:gid", async ({ params, request }) => {
    const g = find(String(params.gid));
    if (!g) return notFound();
    const { swap_category_id: _category, ...patch } = (await request.json()) as Partial<GroupOut>;
    Object.assign(g, patch);
    return HttpResponse.json(g);
  }),
  http.patch("*/modifier-options/:oid", async ({ params, request }) => {
    const o = groups.flatMap((g) => g.options).find((x) => x.id === String(params.oid));
    if (!o) return notFound();
    Object.assign(o, (await request.json()) as Partial<GroupOptionOut>);
    return HttpResponse.json(o);
  }),
  http.get("*/menu-items/:id/doses", ({ params }) => HttpResponse.json(dosesOf(String(params.id)))),
  http.put("*/menu-items/:id/doses/:gid", async ({ params, request }) => {
    const itemId = String(params.id);
    const g = find(String(params.gid));
    if (!g?.amount || !(attached[itemId] ?? []).includes(g.id)) return refuse(400, "DOSE_GROUP_NOT_ON_ITEM", "This is not a dose group of this item");
    const body = (await request.json()) as { by_size: Record<string, number>; max_by_size?: Record<string, number> | null };
    const rule = g.amount;
    const key = `${itemId}:${g.id}`;
    // Left out, the stored ceilings stay; sent, they are replaced.
    const ceilings = body.max_by_size ?? maxBySize.get(key) ?? {};
    if (![...Object.values(body.by_size), ...Object.values(ceilings)].every((n) => inRule(n, rule)))
      return refuse(400, "DOSE_RULE_INVALID", "An amount is outside the dose's range");
    if (Object.entries(ceilings).some(([size, most]) => (body.by_size[size] ?? rule.default) > most))
      return refuse(400, "DOSE_RULE_INVALID", "A size starts above the most it may be");
    bySize.set(key, body.by_size);
    maxBySize.set(key, ceilings);
    return HttpResponse.json(dosesOf(itemId));
  }),
];
