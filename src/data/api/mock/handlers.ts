import { http, HttpResponse, passthrough } from "msw";
import {
  MOCK_STAFF_POOL_SETTINGS,
  mockStaffDrinks,
  mockStaffDrinksSummary,
  mockStaffOrder,
  mockStaffPoolToday,
} from "./staff-pool";
import { defaultsFor } from "@/data/authz/use-authz";
import { APP_TZ } from "@/data/config/constants";
import { useAuthStore } from "@/data/stores/auth.store";
import { rules } from "@/lib/rules";
import type { ServePick } from "@/data/api/generated/models/servePick";
import { comboHandlers } from "./combos";
import { metricsHandlers } from "./metrics";
import { tapHandlers } from "./taps";
import { doseHandlers, mockStudioGroups } from "./dose";
import { choiceHandlers } from "./choices";

import { ALL_BRANCHES_ID } from "@/data/scope/use-scope";
import {
  MOCK_ADDON_CATALOG,
  MOCK_ADDON_ITEMS,
  MOCK_ADDON_SALES,
  MOCK_BRANCH_ADDON_OVERRIDES,
  MOCK_BRANCH_MENU_OVERRIDES,
  MOCK_BRANCH_SALES,
  MOCK_BRANCH_STOCK,
  MOCK_BRANCHES,
  MOCK_CATEGORIES,
  MOCK_COMBINED_ITEM_SALES,
  MOCK_COMPARISON,
  MOCK_CONSUMPTION,
  MOCK_CURRENT_TILL,
  MOCK_DELIVERY_SALES,
  MOCK_DELIVERY_SETTINGS,
  MOCK_INGREDIENT_CATALOG,
  MOCK_INGREDIENT_CATEGORIES,
  MOCK_INVENTORY_SETTINGS,
  MOCK_INVENTORY_VALUATION,
  MOCK_LOW_STOCK,
  MOCK_MENU_CATALOG,
  MOCK_MENU_ITEMS,
  MOCK_ORDERS_PAGE,
  mockOrderDetail,
  MOCK_ORG,
  MOCK_ORG_ID,
  MOCK_PO_LINES,
  MOCK_PUBLIC_MENU,
  MOCK_PURCHASE_ORDERS,
  MOCK_QR,
  MOCK_REORDER_SUGGESTIONS,
  MOCK_TILL_REPORT,
  MOCK_TILL_SPOT_VIEWS,
  MOCK_SHRINKAGE,
  servePickFields,
  MOCK_STOCKTAKES,
  MOCK_SUPPLIERS,
  MOCK_TELLER_STATS,
  MOCK_WAITER_STATS,
  MOCK_USERS,
  MOCK_VARIANCE_REPORT,
  MOCK_WASTE,
  MOCK_PEAK_DAYS,
  MOCK_PEAK_HOURS,
  MOCK_TILL_SESSIONS,
  MOCK_PAYOUT_ROWS,
  MOCK_PAYOUTS_REPORT,
  MOCK_TIMESERIES,
  MOCK_TOKEN,
  MOCK_USER,
  mockCreateDecision,
  mockDecisions,
  mockMarginTargets,
  mockMarginWatch,
  mockMenuMargin,
  mockPutMarginTarget,
  permissionMatrix,
  tillsPage,
  addFloorSection,
  addFloorTable,
  deleteFloorSection,
  deleteFloorTable,
  floorSections,
  floorTables,
  patchFloorSection,
  patchFloorTable,
  addBooking,
  bookingAvailability,
  bookingSettings,
  bookingStats,
  getBooking,
  listBookings,
  patchBooking,
  putBookingSettings,
  setBookingStatus,
  saveFloorLayout,
} from "./data";

const PUBLIC_BRANCHES = [
  {
    id: "br_zamalek",
    name: "Zamalek",
    code: "ZAM",
    in_mall_enabled: true,
    outside_enabled: true,
    umbrella_enabled: true,
    pickup_enabled: true,
    in_mall_open_now: true,
    outside_open_now: true,
    umbrella_open_now: true,
    pickup_open_now: true,
    otp_required: false,
    in_mall_require_location: false,
    timezone: APP_TZ,
  },
  {
    // Everything enabled but closed right now — exercises the menu preview +
    // cart-first checkout "ordering is closed" state.
    id: "br_newcairo",
    name: "New Cairo",
    code: "NC",
    in_mall_enabled: true,
    outside_enabled: true,
    umbrella_enabled: true,
    pickup_enabled: true,
    in_mall_open_now: false,
    outside_open_now: false,
    umbrella_open_now: false,
    pickup_open_now: false,
    otp_required: false,
    in_mall_require_location: true,
    timezone: APP_TZ,
  },
];

const MOCK_ORDER_ITEMS = [
  { name: "Latte", quantity: 2 },
  { name: "Espresso", quantity: 1 },
];

const MOCK_ORDER_ITEMS_2 = [{ name: "Cappuccino", quantity: 1 }];

const MOCK_HISTORY = [
  {
    id: "ord_001",
    delivery_ref: "ZAM-1042",
    status: "delivered",
    created_at: "2026-06-10T14:30:00Z",
    branch_id: "br_zamalek",
    branch_name: "Zamalek",
    channel: "outside",
    customer_name: "Ahmed Hassan",
    subtotal: 18000,
    delivery_fee: 1500,
    discount_amount: 0,
    total: 19500,
    address_line: "14 Hassan Sabry St, Zamalek",
    place_name: null,
    customer_lat: 30.063,
    customer_lng: 31.217,
    items: MOCK_ORDER_ITEMS,
  },
  {
    id: "ord_002",
    delivery_ref: "ZAM-1031",
    status: "cancelled",
    created_at: "2026-06-05T10:15:00Z",
    branch_id: "br_zamalek",
    branch_name: "Zamalek",
    channel: "outside",
    customer_name: "Ahmed Hassan",
    subtotal: 9000,
    delivery_fee: 1500,
    discount_amount: 0,
    total: 10500,
    address_line: "14 Hassan Sabry St, Zamalek",
    place_name: null,
    customer_lat: 30.063,
    customer_lng: 31.217,
    items: MOCK_ORDER_ITEMS_2,
  },
];

const MOCK_PAST_LOCATIONS = [
  {
    branch_id: "br_zamalek",
    channel: "outside",
    address_line: "14 Hassan Sabry St, Zamalek",
    place_name: null,
    floor: null,
    unit_number: null,
    landmark: "Near the Nile",
    customer_lat: 30.063,
    customer_lng: 31.217,
    last_used_at: "2026-06-10T14:30:00Z",
  },
  {
    branch_id: "br_zamalek",
    channel: "in_mall",
    address_line: null,
    place_name: "Madar Coffee",
    floor: "2",
    unit_number: "Unit 14",
    landmark: "Near the main entrance",
    customer_lat: 30.063,
    customer_lng: 31.217,
    last_used_at: "2026-06-08T11:00:00Z",
  },
];

const MOCK_TRACKING = {
  id: "ord_001",
  org_id: "org_madar_demo",
  delivery_ref: "ZAM-1042",
  branch_name: "Zamalek",
  status: "out_for_delivery",
  channel: "outside",
  customer_name: "Ahmed Hassan",
  address_line: "14 Hassan Sabry St, Zamalek",
  place_name: null,
  floor: null,
  unit_number: null,
  cancel_reason: null,
  payment_method_hint: "cash",
  subtotal: 18000,
  delivery_fee: 1500,
  discount_amount: 0,
  total: 19500,
  estimated_prep_minutes: 25,
  created_at: "2026-06-10T14:30:00Z",
  confirmed_at: "2026-06-10T14:32:00Z",
  preparing_at: "2026-06-10T14:35:00Z",
  ready_at: "2026-06-10T14:45:00Z",
  out_for_delivery_at: "2026-06-10T14:48:00Z",
  delivered_at: null,
  cancelled_at: null,
  rejected_at: null,
  items: MOCK_ORDER_ITEMS,
  timezone: APP_TZ,
};

/** The Setup page's answer. A fresh shop (the `empty` demo, or
 *  `localStorage["madar.mock.setup"] = "fresh"`) has its branch and tenders and
 *  nothing else, as signup leaves it; otherwise a shop that sells and still has
 *  advice open, so both faces of the page show under the mock harness. */
let freshShop = (() => {
  try {
    return localStorage.getItem("madar.mock.setup") === "fresh";
  } catch {
    return false;
  }
})();
const maadi = { entity_type: "branch", entity_id: "branch_maadi", name: "Maadi", rule: null, message: null, item_id: null, group_id: null };
const item = (id: string, name: string) => ({ entity_type: "item", entity_id: id, name, rule: null, message: null, item_id: id, group_id: null });
const readiness = () => {
  const check = (key: string, level: "blocking" | "advice", ok: boolean, count: number, problems: unknown[] = [], total: number | null = null) => ({
    key, level, ok, count, total, problems, more: 0,
  });
  const checks = freshShop
    ? [
        check("branch", "blocking", true, 1),
        check("menu", "blocking", false, 0),
        check("payment", "blocking", true, 0, [], 1),
        check("sign_in", "blocking", false, 1, [maadi], 1),
        check("tablet", "blocking", false, 1, [maadi], 1),
        check("items_no_category", "advice", true, 0),
        check("items_zero_price", "advice", true, 0),
        check("required_group_empty", "advice", true, 0),
        check("menu_lint", "advice", true, 0),
        check("recipes", "advice", true, 0, [], 0),
        check("ingredient_costs", "advice", true, 0),
        check("team", "advice", false, 1),
        check("receipt", "advice", false, 0),
      ]
    : [
        check("branch", "blocking", true, 2),
        check("menu", "blocking", true, 9),
        check("payment", "blocking", true, 0, [], 2),
        check("sign_in", "blocking", true, 0, [], 2),
        check("tablet", "blocking", true, 0, [], 2),
        check("items_no_category", "advice", true, 0),
        check("items_zero_price", "advice", false, 1, [item("mi_staff_water", "Staff water")]),
        check("required_group_empty", "advice", true, 0),
        check("menu_lint", "advice", true, 0),
        check("recipes", "advice", false, 5, [item("mi_mocha", "Mocha"), item("mi_cortado", "Cortado"), item("mi_v60", "V60"), item("mi_croissant", "Croissant"), item("mi_cookie", "Cookie")], 9),
        check("ingredient_costs", "advice", true, 0),
        check("team", "advice", true, 4),
        check("receipt", "advice", true, 1),
      ];
  const ready = checks.every((c) => c.ok || c.level === "advice");
  return { org_id: MOCK_ORG_ID, ready, live: !freshShop, first_order_at: freshShop ? null : "2026-06-30T10:00:00Z", checks };
};

/** Echo a create back with a synthetic id so the editors' dialogs succeed under
 *  mock (multipart bodies aren't JSON — fall back to just an id). */
const echoCreated = async ({ request }: { request: Request }) => {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    /* multipart / empty */
  }
  return HttpResponse.json({ id: `mock_${Math.random().toString(36).slice(2)}`, ...body });
};

/**
 * Saving the organisation keeps what was sent (the mock has one org). When its
 * "Who's serving?" rule changes, every branch without its own follows.
 */
const patchOrg = async ({ request }: { request: Request }) => {
  const body = (await request.json()) as Record<string, unknown>;
  for (const [key, value] of Object.entries(body)) {
    if (value != null) (MOCK_ORG as unknown as Record<string, unknown>)[key] = value;
  }
  for (const b of MOCK_BRANCHES) Object.assign(b, servePickFields(b.serve_pick ?? null));
  return HttpResponse.json(MOCK_ORG);
};

/**
 * Saving a branch: `null` keeps a field, except `serve_pick`, where it clears
 * the branch's own rule (back to the business's), as the server does.
 */
const patchBranch = async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
  const body = (await request.json()) as Record<string, unknown>;
  const branch = MOCK_BRANCHES.find((b) => b.id === params.id);
  if (!branch) return HttpResponse.json({ id: params.id, ...body });
  const { serve_pick, pick_teller_at_checkout: _legacy, ...rest } = body;
  for (const [key, value] of Object.entries(rest)) {
    if (value != null) (branch as unknown as Record<string, unknown>)[key] = value;
  }
  if (serve_pick !== undefined) Object.assign(branch, servePickFields((serve_pick as ServePick | null) ?? null));
  return HttpResponse.json(branch);
};

/** All MSW request handlers. Order matters: more specific first. */
const mockItem = (id: string, name: string, ar: string, prices: [string, number][], recipes: [string, string, string, string, number][]) => ({
  id,
  org_id: "org_madar_demo",
  name,
  name_translations: ar ? { ar } : {},
  description: null,
  description_translations: {},
  base_price: prices[0][1],
  category_id: "cat_hot",
  image_url: null,
  is_active: true,
  sizes: prices.map(([label, price_override]) => ({ label, price_override })),
  recipes: recipes.map(([size_label, org_ingredient_id, ingredient_name, ingredient_unit, quantity_used]) => ({
    size_label, org_ingredient_id, ingredient_name, ingredient_unit, quantity_used,
  })),
  sku_costs: [],
});

/** The full items the editors load (`/menu-items/:id`); any other id gets the generic one. */
const MOCK_ITEM_DETAILS: Record<string, ReturnType<typeof mockItem>> = {
  mi_espresso: mockItem("mi_espresso", "Espresso", "إسبريسو", [["Single", 3500], ["Double", 5000]], [
    ["Single", "ing_coffee", "Espresso Beans", "kg", 0.018],
    ["Double", "ing_coffee", "Espresso Beans", "kg", 0.036],
  ]),
  mi_latte: mockItem("mi_latte", "Latte", "لاتيه", [["Regular", 6000], ["Large", 7500]], [
    ["Regular", "ing_coffee", "Espresso Beans", "kg", 0.018],
    ["Regular", "ing_milk", "Whole Milk", "liter", 0.24],
    ["Regular", "ing_vanilla", "Vanilla Syrup", "liter", 0.015],
    ["Large", "ing_coffee", "Espresso Beans", "kg", 0.024],
    ["Large", "ing_milk", "Whole Milk", "liter", 0.32],
    ["Large", "ing_vanilla", "Vanilla Syrup", "liter", 0.02],
  ]),
  mi_generic: mockItem("mi_generic", "Menu Item", "", [["Regular", 5000]], [
    ["Regular", "ing_coffee", "Espresso Beans", "kg", 0.016],
    ["Regular", "ing_milk", "Whole Milk", "liter", 0.2],
  ]),
};
const itemDetail = (id: string) => MOCK_ITEM_DETAILS[id] ?? MOCK_ITEM_DETAILS.mi_generic;

/** The server's `usable_qty` (madar-units, through the wasm): a stored quantity at its ingredient's yield. */
const usableQty = (stored: number, ingredientId: string): number =>
  rules.usable_qty(stored, MOCK_INGREDIENT_CATALOG.find((i) => i.id === ingredientId)?.yield_pct as number | null | undefined);

/** The Studio aggregate of a mock item: its sizes, each with its own (uncosted) recipe lines. */
const mockStudio = (m: ReturnType<typeof mockItem>) => ({
  id: m.id,
  org_id: m.org_id,
  name: m.name,
  name_translations: m.name_translations,
  description: m.description,
  category_id: m.category_id,
  image_url: m.image_url,
  is_active: m.is_active,
  availability: { org_active: true, branches: [] },
  catalog_revision: 1,
  linked_copy_ids: [],
  // Choice groups (and the dose) live in ./dose.
  modifier_groups: mockStudioGroups(m.id),
  options: [],
  recipe_steps: [],
  sizes: m.sizes.map((z, i) => ({
    id: `${m.id}_size_${i}`,
    label: z.label,
    price: z.price_override,
    is_active: true,
    sort: i,
    cost_piastres: null,
    cost_incomplete: true,
    recipe: m.recipes
      .filter((r) => r.size_label === z.label)
      .map((r, j) => ({
        id: `${m.id}_line_${i}_${j}`,
        ingredient_id: r.org_ingredient_id,
        ingredient_name: r.ingredient_name,
        quantity: String(r.quantity_used),
        usable_quantity: String(usableQty(r.quantity_used, r.org_ingredient_id)),
        unit: r.ingredient_unit,
        source: "own",
        line_cost_piastres: null,
      })),
  })),
});

/**
 * `GET /recipes/book` over the mock menu: the items the Items page would list
 * (category, search, recipe filter), each laid out as the server lays it out —
 * sizes as columns, ingredients as rows, costs at the catalogue's prices.
 */
const mockRecipeBook = (url: URL) => {
  const cat = url.searchParams.get("category_id");
  const q = url.searchParams.get("search")?.toLowerCase();
  const hasRecipe = url.searchParams.get("has_recipe");
  const cards = MOCK_MENU_ITEMS.map((m) => {
    const detail = MOCK_ITEM_DETAILS[m.id];
    const sizes = detail ? detail.sizes : [{ label: "one_size", price_override: m.base_price }];
    const rows: { ingredient_id: string; ingredient_name: string; unit: string; source: string; cells: { quantity: number | null; line_cost_piastres: number | null }[] }[] = [];
    const costs = sizes.map(() => 0);
    sizes.forEach((z, col) => {
      for (const r of detail?.recipes.filter((x) => x.size_label === z.label) ?? []) {
        let row = rows.find((x) => x.ingredient_id === r.org_ingredient_id);
        if (!row) {
          row = { ingredient_id: r.org_ingredient_id, ingredient_name: r.ingredient_name, unit: r.ingredient_unit, source: "own", cells: sizes.map(() => ({ quantity: null, line_cost_piastres: null })) };
          rows.push(row);
        }
        const cpu = MOCK_INGREDIENT_CATALOG.find((i) => i.id === r.org_ingredient_id)?.cost_per_unit ?? 0;
        const lineCost = Math.round(r.quantity_used * cpu);
        row.cells[col] = { quantity: usableQty(r.quantity_used, r.org_ingredient_id), line_cost_piastres: lineCost };
        costs[col] += lineCost;
      }
    });
    return {
      menu_item_id: m.id,
      name: m.name,
      name_translations: m.name_translations,
      category_id: m.category_id,
      is_active: m.is_active,
      follows_item_name: null,
      sizes: sizes.map((z, i) => ({
        size_id: `${m.id}_size_${i}`,
        label: z.label,
        price: z.price_override,
        is_active: true,
        base_name: null,
        cost_piastres: rows.length ? costs[i] : null,
        cost_incomplete: false,
        food_cost_pct: rows.length && z.price_override > 0 ? costs[i] / z.price_override : null,
        margin_pct: rows.length && z.price_override > 0 ? (z.price_override - costs[i]) / z.price_override : null,
      })),
      rows,
      steps:
        m.id === "mi_latte"
          ? [
              { position: 1, name: "Pull a double shot", name_ar: "استخلاص جرعة مزدوجة", note: null, note_ar: null },
              { position: 2, name: "Steam the milk", name_ar: "تبخير الحليب", note: "To 60 °C", note_ar: "حتى 60 °م" },
            ]
          : [],
    };
  }).filter(
    (c) =>
      (!cat || c.category_id === cat) &&
      (!q || c.name.toLowerCase().includes(q)) &&
      (hasRecipe == null || (c.rows.length > 0) === (hasRecipe === "true")),
  );
  const used = new Set(cards.map((c) => c.category_id));
  return {
    categories: MOCK_CATEGORIES.filter((c) => used.has(c.id)).map((c) => ({ id: c.id, name: c.name, name_translations: c.name_translations })),
    items: cards,
  };
};

export const handlers = [
  // Vite serves source modules from the same origin; a wildcard API handler
  // (`*/orgs/*`) would otherwise answer `/src/features/orgs/tax-rate.ts` with
  // JSON and break the route's lazy import.
  http.all(/^[^?]*\/(src|node_modules|@vite|@fs|@id)\//, () => passthrough()),
  // ── Demo session ──────────────────────────────────────────────────────────
  // Mirrors the demo backend so `dev:demo` exercises the playground locally:
  // `full` lands on a populated dashboard, `empty` on a fresh shop's Setup.
  http.post("*/demo/session", ({ request }) => {
    const variant = new URL(request.url).searchParams.get("variant") === "empty" ? "empty" : "full";
    freshShop = variant === "empty";
    const expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    return HttpResponse.json({ token: MOCK_TOKEN, org_id: MOCK_ORG_ID, expires_at, variant, user: MOCK_USER });
  }),

  // ── Setup ─────────────────────────────────────────────────────────────────
  http.get("*/orgs/*/readiness", () => HttpResponse.json(readiness())),

  // ── Setup writes (so the editors Setup links to succeed under mock) ──────────
  http.post("*/branches", echoCreated),
  http.post("*/payment-methods", echoCreated),
  http.post("*/categories", echoCreated),
  http.post("*/inventory/orgs/*/catalog", echoCreated),
  http.post("*/users", echoCreated),
  http.post("*/menu-items/*/sizes", echoCreated),
  http.post("*/uploads/menu-items/*", () => HttpResponse.json({ id: "img", image_url: "" })),
  http.post("*/menu-items", echoCreated),
  http.patch("*/orgs/:orgId", patchOrg),
  http.patch("*/orgs/*", echoCreated),
  http.patch("*/branches/:id", patchBranch),
  http.put("*/orgs/*/logo", () => HttpResponse.json({ id: MOCK_ORG_ID, logo_url: null })),

  // The shell's module gate: without it every page fell through to the real API.
  http.get("*/orgs/:id/modules", ({ params }) => HttpResponse.json({ org_id: params.id, modules: ["pos", "dawam"] })),

  // ── Combos, deals, Bundles report (stateful; before the generic menu/orders reads) ──
  ...comboHandlers,
  ...metricsHandlers,
  // Tap to identify: the Programme card, the till picker's devices, the customer's pages.
  ...tapHandlers,
  // Choice groups, "Sold as an amount" and a dose's starting amount per size.
  ...doseHandlers,
  // The choices editor's API (`/choices*`, `/choice-templates`).
  ...choiceHandlers,

  // ── Auth ──────────────────────────────────────────────────────────────────
  http.post("*/auth/login", () =>
    HttpResponse.json({ token: MOCK_TOKEN, user: MOCK_USER, currency_code: "EGP", tax_rate: 0.14 }),
  ),
  // Effective permissions: the mock user holds the owner defaults. Listed
  // before "*/me", which would otherwise answer this path with the wrong shape.
  http.get("*/authz/me", () =>
    HttpResponse.json(defaultsFor(MOCK_USER.role, MOCK_USER.id)),
  ),
  // The plan the session already has (`?mock_plan=free` previews Free): without
  // it, the shell's plan sync read this answer as "unknown" and undid the preview.
  http.get("*/me", () => {
    const { plan, addons } = useAuthStore.getState();
    return HttpResponse.json({ user: MOCK_USER, currency_code: "EGP", tax_rate: 0.14, plan, addons });
  }),
  // The current user's permission list (auth bootstrap). Scoped to the real API
  // path so it can't shadow Vite's "/src/routes/_app/permissions.tsx" module URL.
  http.get("*/permissions/user/*", () => HttpResponse.json({ permissions: [] })),

  // ── OTP ───────────────────────────────────────────────────────────────────
  http.post("*/otp/request", () => HttpResponse.json({ success: true })),
  http.post("*/otp/verify", () => HttpResponse.json({ device_token: "mock_device_token_abc123" })),

  // ── Public ordering ───────────────────────────────────────────────────────
  // Whose shop a guest page belongs to. The real endpoint has already applied
  // the branding tier, so this answers with the shop's own palette either way.
  http.get("*/public/orgs/brand", () =>
    HttpResponse.json({
      org_id: MOCK_ORG.id,
      name: MOCK_ORG.name,
      slug: MOCK_ORG.slug,
      custom_branding: MOCK_ORG.custom_branding,
      logo_url: MOCK_ORG.logo_url,
      logo_is_mark: false,
      card_image_url: null,
      background_color: "#0D6273",
      foreground_color: "#EFF3F4",
      accent_color: "#2E94A6",
    }),
  ),
  http.get("*/public/branches/:branchId/menu", () => HttpResponse.json(MOCK_PUBLIC_MENU)),
  http.get("*/public/branches/:branchId/delivery-quote", () =>
    HttpResponse.json({ status: "ok", fee: 1500, distance_meters: 2400, zone_id: "z1", zone_name: "Zone A" }),
  ),
  http.get("*/public/branches", () => HttpResponse.json(PUBLIC_BRANCHES)),
  http.get("*/public/delivery-orders/history", () => HttpResponse.json(MOCK_HISTORY)),
  http.get("*/public/delivery-orders/past-locations", () => HttpResponse.json(MOCK_PAST_LOCATIONS)),
  http.get("*/public/delivery-orders/:id/track", () => HttpResponse.json(MOCK_TRACKING)),
  http.post("*/public/delivery-orders", () =>
    HttpResponse.json({ id: "ord_new_001", delivery_ref: "ZAM-1099", status: "received" }),
  ),

  // ── Reports ───────────────────────────────────────────────────────────────
  http.get("*/reports/orgs/*/comparison", () => HttpResponse.json(MOCK_COMPARISON)),
  http.get("*/reports/branches/*/tills", () => HttpResponse.json(MOCK_TILL_SESSIONS)),
  http.get("*/reports/branches/*/payouts/rows", ({ request }) => {
    // With `limit`, one page (newest first), as the export reads it; without, the whole list.
    const q = new URL(request.url).searchParams;
    const limit = q.get("limit");
    if (limit === null) return HttpResponse.json(MOCK_PAYOUT_ROWS);
    const offset = Number(q.get("offset") ?? 0);
    return HttpResponse.json(MOCK_PAYOUT_ROWS.slice(offset, offset + Math.min(Math.max(Number(limit), 1), 2000)));
  }),
  http.get("*/reports/branches/*/payouts", ({ request }) =>
    HttpResponse.json(MOCK_PAYOUTS_REPORT(new URL(request.url).searchParams.get("granularity") ?? "day")),
  ),
  http.get("*/reports/branches/*/sales/timeseries", () => HttpResponse.json(MOCK_TIMESERIES)),
  http.get("*/reports/branches/*/sales/peak-hours", () => HttpResponse.json(MOCK_PEAK_HOURS)),
  http.get("*/reports/branches/*/sales/peak-days", () => HttpResponse.json(MOCK_PEAK_DAYS)),
  http.get("*/reports/branches/*/delivery-sales", () => HttpResponse.json(MOCK_DELIVERY_SALES)),
  http.get("*/reports/branches/*/sales", () => HttpResponse.json(MOCK_BRANCH_SALES)),
  http.get("*/reports/orgs/*/inventory-valuation", () => HttpResponse.json(MOCK_INVENTORY_VALUATION)),
  http.get("*/reports/orgs/*/low-stock", () => HttpResponse.json(MOCK_LOW_STOCK)),
  http.get("*/reports/branches/*/inventory-valuation", () => HttpResponse.json(MOCK_INVENTORY_VALUATION)),
  http.get("*/reports/branches/*/low-stock", () => HttpResponse.json(MOCK_LOW_STOCK)),
  http.get("*/reports/branches/*/waste-report", () => HttpResponse.json(MOCK_WASTE)),
  http.get("*/reports/orgs/*/waste-report", () => HttpResponse.json(MOCK_WASTE)),
  http.get("*/reports/branches/*/consumption", () => HttpResponse.json(MOCK_CONSUMPTION)),
  http.get("*/reports/orgs/*/consumption", () => HttpResponse.json(MOCK_CONSUMPTION)),
  http.get("*/reports/branches/*/shrinkage", () => HttpResponse.json(MOCK_SHRINKAGE)),
  http.get("*/reports/orgs/*/shrinkage", () => HttpResponse.json(MOCK_SHRINKAGE)),
  http.get("*/reports/branches/*/items-combined", () => HttpResponse.json(MOCK_COMBINED_ITEM_SALES)),
  http.get("*/reports/branches/*/addons", () => HttpResponse.json(MOCK_ADDON_SALES)),
  http.get("*/reports/branches/*/tellers", () => HttpResponse.json(MOCK_TELLER_STATS)),
  http.get("*/reports/branches/*/waiters", () => HttpResponse.json(MOCK_WAITER_STATS)),

  // ── Insights (menu profitability) ─────────────────────────────────────────
  http.get("*/insights/branches/*/margin-watch", () => HttpResponse.json(mockMarginWatch())),
  http.get("*/insights/branches/*/menu-margin", () => HttpResponse.json(mockMenuMargin())),
  http.get("*/insights/margin-target", () => HttpResponse.json(mockMarginTargets())),
  http.put("*/insights/margin-target", async ({ request }) => {
    const body = (await request.json()) as { branch_id?: string | null; target_pct: number };
    return HttpResponse.json(mockPutMarginTarget(body));
  }),
  http.get("*/insights/decisions", () => HttpResponse.json(mockDecisions)),
  http.post("*/insights/decisions", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(mockCreateDecision(body));
  }),

  // ── Links page (the shop's own address) ──────────────────────────────────
  // In-memory, like the floor: a reload re-seeds it. The public read is built
  // from the same settings, so the editor's preview follows its saves.
  // The menu without prices: its own settings beside the links page, every plan.
  http.get("*/orgs/:id/links-page/menu-display", () => HttpResponse.json(mockMenuDisplaySettings())),
  http.put("*/orgs/:id/links-page/menu-display", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(mockSaveMenuDisplay(body));
  }),
  http.get("*/public/menu-display", () =>
    mockMenuDisplay.enabled ? HttpResponse.json(mockPublicMenuDisplay()) : HttpResponse.json({ error: "No menu at that address" }, { status: 404 }),
  ),
  http.get("*/orgs/:id/links-page", () => HttpResponse.json(mockLinksSettings())),
  http.put("*/orgs/:id/links-page", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(mockSaveLinks(body));
  }),
  http.get("*/orgs/:id/links-qr", ({ request }) =>
    new URL(request.url).searchParams.get("target") === "menu_display"
      ? HttpResponse.json({ ...MOCK_QR("org_menu_display", "madar-coffee", "madar-menu"), long_url: mockMenuDisplayUrl() })
      : HttpResponse.json(MOCK_QR("org_links", "madar-coffee", "madar")),
  ),
  http.get("*/public/orgs/links", () => HttpResponse.json(mockPublicLinks())),

  // ── Org ───────────────────────────────────────────────────────────────────
  http.get("*/orgs/:orgId", () => HttpResponse.json(MOCK_ORG)),
  http.get("*/branches", () => HttpResponse.json(MOCK_BRANCHES)),
  http.get("*/timezones", () => HttpResponse.json([])),

  // ── Menu ──────────────────────────────────────────────────────────────────
  http.get("*/categories", () => HttpResponse.json(MOCK_CATEGORIES)),
  http.put("*/categories/order", async ({ request }) => {
    const { ordered_ids } = (await request.json()) as { ordered_ids: string[] };
    const byId = new Map(MOCK_CATEGORIES.map((c) => [c.id, c]));
    const reordered = ordered_ids.map((id, i) => ({ ...byId.get(id), display_order: i }));
    return HttpResponse.json(reordered);
  }),
  http.get("*/costing/catalog", () => HttpResponse.json(MOCK_MENU_CATALOG)),
  http.get("*/recipes/book", ({ request }) => HttpResponse.json(mockRecipeBook(new URL(request.url)))),
  http.get("*/addon-items/catalog", () => HttpResponse.json(MOCK_ADDON_CATALOG)),
  http.get("*/addon-items", () => HttpResponse.json(MOCK_ADDON_ITEMS)),

  // ── Branch overrides ──────────────────────────────────────────────────────
  http.get("*/branch-menu-overrides", () => HttpResponse.json(MOCK_BRANCH_MENU_OVERRIDES)),
  http.get("*/branch-addon-overrides", () => HttpResponse.json(MOCK_BRANCH_ADDON_OVERRIDES)),

  http.get("*/menu-items/:id/studio", ({ params }) => HttpResponse.json(mockStudio(itemDetail(String(params.id))))),
  http.get("*/menu-items/:id/addon-slots", () => HttpResponse.json([])),
  http.get("*/menu-items/:id/optional-fields", () => HttpResponse.json([])),
  http.get("*/menu-items/:id", ({ params }) => HttpResponse.json(itemDetail(String(params.id)))),
  http.get("*/menu-items", () => HttpResponse.json(MOCK_MENU_ITEMS)),

  // ── Inventory ─────────────────────────────────────────────────────────────
  http.get("*/inventory/orgs/*/categories", () => HttpResponse.json(MOCK_INGREDIENT_CATEGORIES)),
  http.get("*/inventory/orgs/*/catalog", ({ request }) => {
    // `status`: active | archived | all (the default, what older builds read).
    const status = new URL(request.url).searchParams.get("status");
    const rows = MOCK_INGREDIENT_CATALOG as Array<{ archived_at?: string | null }>;
    if (status === "active") return HttpResponse.json(rows.filter((r) => !r.archived_at));
    if (status === "archived") return HttpResponse.json(rows.filter((r) => r.archived_at));
    return HttpResponse.json(rows);
  }),
  http.get("*/inventory/orgs/*/catalog/:id/usage", ({ params }) => {
    const ing = MOCK_INGREDIENT_CATALOG.find((i) => i.id === params.id);
    return HttpResponse.json({
      ingredient_id: params.id, name: ing?.name ?? "", unit: ing?.unit ?? "g", archived_at: null,
      usages: [], stock: [], needs_confirmation: false, never_used: true,
    });
  }),
  http.post("*/inventory/orgs/*/catalog/:id/archive", ({ params }) => {
    const ing = MOCK_INGREDIENT_CATALOG.find((i) => i.id === params.id) as ({ archived_at?: string | null } | undefined);
    if (ing) ing.archived_at = ing.archived_at ?? new Date().toISOString();
    return HttpResponse.json(ing ?? {});
  }),
  http.post("*/inventory/orgs/*/catalog/:id/unarchive", ({ params }) => {
    const ing = MOCK_INGREDIENT_CATALOG.find((i) => i.id === params.id) as ({ archived_at?: string | null } | undefined);
    if (ing) ing.archived_at = null;
    return HttpResponse.json(ing ?? {});
  }),
  http.get("*/inventory/orgs/*/settings", () => HttpResponse.json(MOCK_INVENTORY_SETTINGS)),
  http.get("*/inventory/branches/*/stock", () => HttpResponse.json(MOCK_BRANCH_STOCK)),
  http.get("*/inventory/branches/*/waste", () => HttpResponse.json([])),
  http.get("*/inventory/branches/*/transfers", () => HttpResponse.json([])),

  // ── Purchasing ────────────────────────────────────────────────────────────
  // A single PO returns its full shape (PurchaseOrder + lines) for the receive dialog.
  http.get("*/purchasing/orders/:poId/receipts", () => HttpResponse.json([])),
  http.get("*/purchasing/orders/:poId", ({ params }) => {
    const po = MOCK_PURCHASE_ORDERS.find((p) => p.id === params.poId) ?? MOCK_PURCHASE_ORDERS[0];
    return HttpResponse.json({ ...po, lines: MOCK_PO_LINES[po.id] ?? [] });
  }),
  http.get("*/purchasing/orgs/*/last-prices", ({ request }) =>
    HttpResponse.json(mockLastPrices(new URL(request.url).searchParams.get("supplier_id"))),
  ),
  http.get("*/purchasing/orgs/*/orders", () => HttpResponse.json(MOCK_PURCHASE_ORDERS)),
  http.get("*/purchasing/orgs/*/suppliers", () => HttpResponse.json(MOCK_SUPPLIERS)),
  http.get("*/purchasing/branches/*/reorder-suggestions", () => HttpResponse.json(MOCK_REORDER_SUGGESTIONS)),
  http.get("*/purchasing/branches/:branchId/orders", ({ params }) => {
    const data = params.branchId === ALL_BRANCHES_ID ? MOCK_PURCHASE_ORDERS : MOCK_PURCHASE_ORDERS.filter((p) => p.branch_id === params.branchId);
    return HttpResponse.json(data);
  }),

  // ── Stocktakes ────────────────────────────────────────────────────────────
  http.get("*/stocktakes/:id/variance-report", () => HttpResponse.json(MOCK_VARIANCE_REPORT)),
  http.get("*/stocktakes/branches/:branchId", ({ params }) => {
    const data = params.branchId === ALL_BRANCHES_ID ? MOCK_STOCKTAKES : MOCK_STOCKTAKES.filter((s) => s.branch_id === params.branchId);
    return HttpResponse.json(data);
  }),

  // ── Admin / catalog ───────────────────────────────────────────────────────
  http.get("*/discounts", () => HttpResponse.json([])),
  // Per-user permission matrix (resource × action) must precede the bare /users.
  http.get("*/permissions/matrix/:userId", ({ params }) =>
    HttpResponse.json(permissionMatrix(params.userId as string)),
  ),
  http.get("*/permissions/matrix", () => HttpResponse.json([])),
  http.get("*/users", () => HttpResponse.json(MOCK_USERS)),

  // ── QR codes ──────────────────────────────────────────────────────────────
  http.get("*/branches/:id/qr", ({ request }) => {
    const inMall = new URL(request.url).searchParams.has("place_name");
    return HttpResponse.json(MOCK_QR(inMall ? "branch_in_mall" : "branch", "madar-coffee/zamalek", inMall ? "zm-mall" : "zm-menu"));
  }),
  http.get("*/orgs/:id/qr", () => HttpResponse.json(MOCK_QR("org", "madar-coffee", "madar"))),

  // Tills (TILLS_CONTRACT §2.2)
  http.get("*/tills/branches/:branchId/current", () => HttpResponse.json(MOCK_CURRENT_TILL)),
  http.get("*/tills/branches/:branchId/open", ({ params }) =>
    HttpResponse.json(tillsPage(params.branchId as string).data.filter((s) => s.status === "open")),
  ),
  http.get("*/tills/branches/:branchId", ({ params, request }) => HttpResponse.json(tillsPage(params.branchId as string, new URL(request.url)))),
  http.get("*/tills/:tillId/report", ({ params }) => HttpResponse.json(MOCK_TILL_REPORT(params.tillId as string))),
  http.get("*/tills/:tillId/spot-views", ({ params }) => HttpResponse.json(MOCK_TILL_SPOT_VIEWS(params.tillId as string))),
  http.get("*/tills/:tillId/cash-movements", () => HttpResponse.json([])),

  // ── Delivery settings ─────────────────────────────────────────────────────
  http.get("*/delivery/channel-addon-overrides", () => HttpResponse.json([])),
  http.get("*/delivery/channel-overrides", () => HttpResponse.json([])),
  http.get("*/delivery/zones", () => HttpResponse.json([])),
  http.get("*/delivery/settings", () => HttpResponse.json(MOCK_DELIVERY_SETTINGS)),

  // ── Orders ────────────────────────────────────────────────────────────────
  http.get("*/orders", () => HttpResponse.json(MOCK_ORDERS_PAGE)),
  // One order, for the sheet: the sales behind the seeded staff drinks, and
  // every seeded list row; anything else falls through as it did before.
  http.get("*/orders/:id", ({ params }) => {
    const found = mockStaffOrder(params.id as string) ?? mockOrderDetail(params.id as string);
    return found ? HttpResponse.json(found) : undefined;
  }),

  // ── Staff drinks pool ─────────────────────────────────────────────────────
  // `drinks/summary` before `drinks`: same query, and the strip must describe
  // exactly the rows listed under it.
  // A branch with no row of its own follows the organisation, as the backend answers it.
  http.get("*/staff-pool/settings", ({ request }) => {
    const branchId = new URL(request.url).searchParams.get("branch_id");
    return HttpResponse.json(branchId ? { ...MOCK_STAFF_POOL_SETTINGS, branch_id: branchId, inherited: true } : MOCK_STAFF_POOL_SETTINGS);
  }),
  http.put("*/staff-pool/settings", echoCreated),
  http.get("*/staff-pool/today", ({ request }) => {
    const q = new URL(request.url).searchParams;
    return HttpResponse.json(mockStaffPoolToday(q.get("branch_id"), q.get("business_date")));
  }),
  http.get("*/staff-pool/drinks/summary", ({ request }) => {
    const q = new URL(request.url).searchParams;
    return HttpResponse.json(mockStaffDrinksSummary(q.get("to"), q.get("overspent_only") === "true"));
  }),
  http.get("*/staff-pool/drinks", ({ request }) => {
    const q = new URL(request.url).searchParams;
    return HttpResponse.json(mockStaffDrinks(q.get("to"), q.get("overspent_only") === "true"));
  }),

  // ── Floor plan ────────────────────────────────────────────────────────────
  // A real, mutable room. The floor editor is direct manipulation, so it can
  // only be exercised (or reviewed) against tables that actually move, resize,
  // rotate and save. Seeded with an arranged room rather than a grid, including
  // tables left `dirty` by a checkout — the state the POS's bussing flow hands
  // over, and the one the dashboard must not show as available.
  http.get("*/floor/sections", ({ request }) =>
    HttpResponse.json(floorSections(branchOf(request))),
  ),
  http.post("*/floor/sections", async ({ request }) => {
    const body = (await request.json()) as { branch_id: string; name: string };
    return HttpResponse.json(addFloorSection(body.branch_id, body.name), { status: 201 });
  }),
  http.patch("*/floor/sections/:id", async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(patchFloorSection(params.id as string, body));
  }),
  http.delete("*/floor/sections/:id", ({ params }) => {
    deleteFloorSection(params.id as string);
    return new HttpResponse(null, { status: 204 });
  }),
  http.get("*/floor/tables", ({ request }) =>
    HttpResponse.json(floorTables(branchOf(request))),
  ),
  http.post("*/floor/tables", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(addFloorTable(body), { status: 201 });
  }),
  http.patch("*/floor/tables/:id/status", async ({ params, request }) => {
    const body = (await request.json()) as { status: string };
    return HttpResponse.json(patchFloorTable(params.id as string, { status: body.status }));
  }),
  http.patch("*/floor/tables/:id", async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(patchFloorTable(params.id as string, body));
  }),
  http.delete("*/floor/tables/:id", ({ params }) => {
    deleteFloorTable(params.id as string);
    return new HttpResponse(null, { status: 204 });
  }),
  http.put("*/floor/layout", async ({ request }) => {
    const body = (await request.json()) as {
      branch_id: string;
      tables: Record<string, unknown>[];
    };
    return HttpResponse.json(saveFloorLayout(body.branch_id, body.tables));
  }),
  // ── bookings (floor-layer reservations) ──────────────────────────────
  http.get("*/bookings/settings", ({ request }) =>
    HttpResponse.json(bookingSettings(branchOf(request))),
  ),
  http.put("*/bookings/settings", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(putBookingSettings(body));
  }),
  http.get("*/bookings/availability", ({ request }) => {
    const url = new URL(request.url);
    return HttpResponse.json(bookingAvailability(branchOf(request), url.searchParams.get("date") ?? "", Number(url.searchParams.get("party_size") ?? 2)));
  }),
  http.get("*/bookings/stats", () => HttpResponse.json(bookingStats())),
  http.get("*/bookings", ({ request }) => {
    const url = new URL(request.url);
    return HttpResponse.json(listBookings(branchOf(request), url.searchParams.get("date")));
  }),
  http.post("*/bookings", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(addBooking(body), { status: 201 });
  }),
  http.get("*/bookings/:id", ({ params }) => {
    const b = getBooking(params.id as string);
    return b ? HttpResponse.json(b) : new HttpResponse(null, { status: 404 });
  }),
  http.patch("*/bookings/:id", async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(patchBooking(params.id as string, body));
  }),
  http.post("*/bookings/:id/cancel", ({ params }) => HttpResponse.json(setBookingStatus(params.id as string, "cancelled"))),
  http.post("*/bookings/:id/no-show", ({ params }) => HttpResponse.json(setBookingStatus(params.id as string, "no_show"))),
  http.post("*/bookings/:id/seat", ({ params }) => HttpResponse.json(setBookingStatus(params.id as string, "seated"))),
  http.post("*/bookings/:id/complete", ({ params }) => HttpResponse.json(setBookingStatus(params.id as string, "completed"))),
  // The live board joins occupancy onto the layout from these two.
  http.get("*/held-orders", () => HttpResponse.json({ server_time: new Date().toISOString(), held_orders: [] })),
  http.get("*/open-tickets", () => HttpResponse.json([])),
];

/** The branch a floor request is scoped to (query param on every floor read). */
function branchOf(request: Request): string {
  return new URL(request.url).searchParams.get("branch_id") ?? "br_zamalek";
}

// ── Links page mock state ─────────────────────────────────────────────────────
type MockLinksItem = {
  kind: "order" | "menu" | "rewards" | "book" | "custom";
  visible: boolean;
  id?: string | null;
  title_en?: string | null;
  title_ar?: string | null;
  url?: string | null;
};
const mockLinks = {
  items: [
    { kind: "order", visible: true },
    { kind: "menu", visible: true },
    { kind: "rewards", visible: true },
    { kind: "book", visible: true },
    { kind: "custom", visible: true, id: "c1", title_en: "Beans to brew at home", title_ar: "بن للتحضير في البيت", url: "https://example.com/beans" },
  ] as MockLinksItem[],
  tagline_en: "Specialty coffee, roasted in small batches." as string | null,
  tagline_ar: "قهوة مختصة نحمّصها بكميات صغيرة." as string | null,
  show_cover: true,
  show_branches: true,
  branches: {} as Record<string, { visible: boolean; maps_url: string | null }>,
  social_links: { instagram: "https://instagram.com/madar", whatsapp: "https://wa.me/201000000000" } as Record<string, string>,
};
const MOCK_SHOP = "https://madar.madar-pos.cloud";
const MODULE_PATH: Record<string, string> = { order: "/order/", menu: "/order/menu", rewards: "/rewards", book: "/book/" };

function mockLinksSettings() {
  return {
    items: mockLinks.items,
    tagline_en: mockLinks.tagline_en,
    tagline_ar: mockLinks.tagline_ar,
    show_cover: mockLinks.show_cover,
    show_branches: mockLinks.show_branches,
    branches: MOCK_BRANCHES.map((b) => ({
      id: b.id,
      name: b.name,
      address: b.address ?? null,
      phone: b.phone ?? null,
      visible: mockLinks.branches[b.id]?.visible ?? true,
      maps_url: mockLinks.branches[b.id]?.maps_url ?? null,
    })),
    social_links: mockLinks.social_links,
    modules: (["order", "menu", "rewards", "book"] as const).map((kind) => ({
      kind,
      available: true,
      branch_names: kind === "menu" ? [] : MOCK_BRANCHES.map((b) => b.name),
      path: MODULE_PATH[kind],
    })),
    public_url: `${MOCK_SHOP}/`,
    custom_branding: true,
    card_image_url: null,
    loyalty_mode: "visits",
  };
}

function mockSaveLinks(body: Record<string, unknown>) {
  if (Array.isArray(body.items)) mockLinks.items = body.items as MockLinksItem[];
  mockLinks.tagline_en = (body.tagline_en as string | null) ?? null;
  mockLinks.tagline_ar = (body.tagline_ar as string | null) ?? null;
  mockLinks.show_cover = !!body.show_cover;
  mockLinks.show_branches = !!body.show_branches;
  for (const b of (body.branches as { branch_id: string; visible: boolean; maps_url?: string | null }[]) ?? []) {
    mockLinks.branches[b.branch_id] = { visible: b.visible, maps_url: b.maps_url ?? null };
  }
  for (const [k, v] of Object.entries((body.social_links as Record<string, string>) ?? {})) {
    if (v) mockLinks.social_links[k] = v;
    else delete mockLinks.social_links[k];
  }
  return mockLinksSettings();
}

// ── The menu without prices ───────────────────────────────────────────────────
const mockMenuDisplay = {
  enabled: true,
  title_en: "Our menu" as string | null,
  title_ar: "قائمتنا" as string | null,
  branch_id: null as string | null,
};

/** A shop on Free has no own host: the generic one, the shop in the path. */
function mockMenuDisplayUrl() {
  return useAuthStore.getState().plan === "free"
    ? `https://loyalty.madar-pos.cloud/menu/${MOCK_ORG.id}`
    : `${MOCK_SHOP}/menu`;
}

function mockMenuDisplaySettings() {
  return {
    ...mockMenuDisplay,
    effective_branch_id: mockMenuDisplay.branch_id ?? MOCK_BRANCHES[0]?.id ?? null,
    branches: MOCK_BRANCHES.map((b) => ({ id: b.id, name: b.name })),
    public_url: mockMenuDisplayUrl(),
  };
}

function mockSaveMenuDisplay(body: Record<string, unknown>) {
  const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  mockMenuDisplay.enabled = !!body.enabled;
  mockMenuDisplay.title_en = clean(body.title_en);
  mockMenuDisplay.title_ar = clean(body.title_ar);
  mockMenuDisplay.branch_id = (body.branch_id as string | null) ?? null;
  return mockMenuDisplaySettings();
}

/** Mock "photos": a warm gradient per item, so the cards show what a photo looks like. */
const mockPhoto = (a: string, b: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><radialGradient id="g" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect width="160" height="160" fill="url(#g)"/><circle cx="80" cy="84" r="44" fill="#fff" fill-opacity=".85"/><circle cx="80" cy="84" r="33" fill="${b}" fill-opacity=".9"/></svg>`,
  )}`;
const PHOTOS = [mockPhoto("#e9c79a", "#7a4a2a"), mockPhoto("#f3e1c2", "#b07a4a"), mockPhoto("#d9e7d2", "#5b7f52"), mockPhoto("#f6d2c4", "#b4553e")];

/** What the server sends: the priced mock menu with every figure dropped (as `strip_prices`). */
function mockPublicMenuDisplay() {
  const branch = MOCK_BRANCHES.find((b) => b.id === mockMenuDisplay.branch_id) ?? MOCK_BRANCHES[0];
  return {
    brand: {
      org_id: MOCK_ORG.id,
      name: MOCK_ORG.name,
      slug: MOCK_ORG.slug,
      custom_branding: true,
      logo_url: MOCK_ORG.logo_url,
      logo_is_mark: false,
      card_image_url: null,
      background_color: "#0D6273",
      foreground_color: "#EFF3F4",
      accent_color: "#2E94A6",
    },
    title_en: mockMenuDisplay.title_en,
    title_ar: mockMenuDisplay.title_ar,
    branch: { id: branch.id, name: branch.name },
    menu: {
      categories: MOCK_PUBLIC_MENU.categories.map((c) => ({
        id: c.id,
        name: c.name,
        name_translations: c.name_translations,
        image_url: null,
        display_order: 0,
      })),
      items: MOCK_PUBLIC_MENU.items.map((i, n) => ({
        id: i.id,
        category_id: i.category_id,
        name: i.name,
        name_translations: i.name_translations,
        description: i.description,
        image_url: PHOTOS[n % PHOTOS.length],
        sizes: i.sizes.map((z) => ({ label: z.label })),
        optionals: [],
        default_milk_addon_id: i.default_milk_addon_id,
        allowed_addon_ids: i.allowed_addon_ids,
        modifier_groups: [],
        kind: "item",
        combo: null,
      })),
      addons: MOCK_PUBLIC_MENU.addons.map((a) => ({
        addon_item_id: a.addon_item_id,
        name: a.name,
        name_translations: a.name_translations,
        type: a.type,
        is_available: a.is_available,
      })),
    },
  };
}

function mockPublicLinks() {
  return {
    brand: {
      org_id: MOCK_ORG.id,
      name: MOCK_ORG.name,
      slug: MOCK_ORG.slug,
      custom_branding: true,
      logo_url: MOCK_ORG.logo_url,
      logo_is_mark: false,
      card_image_url: null,
      background_color: "#0D6273",
      foreground_color: "#EFF3F4",
      accent_color: "#2E94A6",
    },
    tagline_en: mockLinks.tagline_en,
    tagline_ar: mockLinks.tagline_ar,
    cover_image_url: null,
    items: mockLinks.items
      .filter((i) => i.visible)
      .map((i) =>
        i.kind === "custom"
          ? { kind: "custom", href: i.url ?? "", path: null, title_en: i.title_en, title_ar: i.title_ar, branch_names: [], channels: [] }
          : { kind: i.kind, href: `${MOCK_SHOP}${MODULE_PATH[i.kind]}`, path: MODULE_PATH[i.kind], branch_names: MOCK_BRANCHES.map((b) => b.name), channels: i.kind === "order" ? ["pickup", "delivery"] : [] },
      ),
    socials: Object.entries(mockLinks.social_links).map(([key, url]) => ({ key, label: key, url })),
    branches: mockLinks.show_branches
      ? MOCK_BRANCHES.filter((b) => mockLinks.branches[b.id]?.visible ?? true).map((b) => ({
          id: b.id,
          name: b.name,
          address: b.address ?? null,
          phone: b.phone ?? null,
          directions_url: mockLinks.branches[b.id]?.maps_url ?? null,
        }))
      : [],
    loyalty_mode: "visits",
  };
}

/**
 * GET /purchasing/orgs/{org}/last-prices over the mock POs, like the server:
 * per ingredient the asked supplier's newest line (received before ordered
 * before cancelled), else anyone's, in the line's unit and its measure's.
 */
function mockLastPrices(supplierId: string | null) {
  const FAMILY: Record<string, [string, number][]> = {
    g: [["g", 1], ["kg", 1000]], kg: [["g", 0.001], ["kg", 1]],
    ml: [["ml", 1], ["l", 1000]], l: [["ml", 0.001], ["l", 1]], pcs: [["pcs", 1]],
  };
  const tier = (status: string) => (status === "received" || status === "partially_received" ? 0 : status === "cancelled" ? 2 : 1);
  const best = new Map<string, Record<string, unknown>>();
  const rank = (c: { fromSupplier: boolean; status: string; at: string }) => [c.fromSupplier ? 0 : 1, tier(c.status), -Date.parse(c.at)];
  const better = (a: number[], b: number[]) => {
    const i = a.findIndex((v, n) => v !== b[n]);
    return i >= 0 && a[i] < b[i];
  };
  for (const po of MOCK_PURCHASE_ORDERS) {
    for (const l of MOCK_PO_LINES[po.id] ?? []) {
      const id = l.org_ingredient_id as string;
      const cand = { fromSupplier: !!supplierId && po.supplier_id === supplierId, status: po.status, at: po.received_at ?? po.created_at };
      const prev = best.get(id);
      if (prev && !better(rank(cand), rank(prev._rank as typeof cand))) continue;
      const unitPrice = l.unit_cost_exact as number;
      const perBase = unitPrice / (l.units_per_purchase_unit as number);
      const prices = [
        { unit: l.purchase_unit as string, unit_price: unitPrice },
        ...(FAMILY[l.unit as string] ?? [])
          .filter(([u]) => u !== l.purchase_unit)
          .map(([u, f]) => ({ unit: u, unit_price: Math.round(perBase * f * 1e6) / 1e6 })),
      ];
      best.set(id, {
        _rank: cand,
        org_ingredient_id: id,
        source: cand.fromSupplier ? "supplier" : "any",
        supplier_id: po.supplier_id,
        supplier_name: po.supplier_name,
        po_id: po.id,
        po_status: po.status,
        received: tier(po.status) === 0,
        ordered_at: po.created_at,
        received_at: po.received_at,
        unit: l.purchase_unit,
        unit_price: unitPrice,
        prices,
      });
    }
  }
  return [...best.values()].map(({ _rank, ...row }) => { void _rank; return row; });
}
