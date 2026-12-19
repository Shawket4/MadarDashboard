/**
 * Curated, realistic seed data for the dev preview harness (VITE_MOCK=1).
 * Money is in piastres (1 EGP = 100), matching the real backend contract.
 * Deterministic — no Math.random — so screenshots are stable across runs.
 */
import type { Org } from "@/data/api/generated/models/org";
import type { Branch } from "@/data/api/generated/models/branch";
import type { ServePick } from "@/data/api/generated/models/servePick";
import type { BranchComparison } from "@/data/api/generated/models/branchComparison";
import type { OrgComparisonReport } from "@/data/api/generated/models/orgComparisonReport";
import type { TimeseriesPoint } from "@/data/api/generated/models/timeseriesPoint";
import type { TillSessionRow } from "@/data/api/generated/models/tillSessionRow";
import type { PayoutRow } from "@/data/api/generated/models/payoutRow";
import type { PayoutsReport } from "@/data/api/generated/models/payoutsReport";
import type { BranchSalesReport } from "@/data/api/generated/models/branchSalesReport";
import type { DeliverySalesReport } from "@/data/api/generated/models/deliverySalesReport";
import type { Order } from "@/data/api/generated/models/order";
import type { OrderFull } from "@/data/api/generated/models/orderFull";
import type { OrderSummary } from "@/data/api/generated/models/orderSummary";
import type { PaginatedOrders } from "@/data/api/generated/models/paginatedOrders";
import type { PeakHourPoint } from "@/data/api/generated/models/peakHourPoint";
import type { PeakDayPoint } from "@/data/api/generated/models/peakDayPoint";
import type { UserPublic } from "@/data/types";
import { ALL_BRANCHES_ID } from "@/data/scope/use-scope";

export const MOCK_ORG_ID = "org_madar_demo";
export const MOCK_TOKEN = "mock.session.token";

export const MOCK_USER: UserPublic = {
  id: "usr_demo_admin",
  name: "Shawket Ibrahim",
  email: "shawket@madar.app",
  phone: "+20 100 000 0000",
  role: "org_admin",
  org_id: MOCK_ORG_ID,
  branch_id: null,
  is_active: true,
};

const NOW_ISO = "2026-06-16T09:24:00Z";

/** Split a piastres total into a realistic payment-method map. */
function methodSplit(total: number): Record<string, number> {
  const cash = Math.round(total * 0.34);
  const card = Math.round(total * 0.31);
  const talabat_online = Math.round(total * 0.18);
  const digital_wallet = Math.round(total * 0.1);
  const talabat_cash = total - cash - card - talabat_online - digital_wallet;
  return { cash, card, talabat_online, digital_wallet, talabat_cash };
}

interface BranchSeed {
  id: string;
  name: string;
  revenue: number;
  orders: number;
  voided: number;
}

const BRANCH_SEEDS: BranchSeed[] = [
  { id: "br_zamalek", name: "Zamalek", revenue: 4_820_000, orders: 612, voided: 14 },
  { id: "br_newcairo", name: "New Cairo", revenue: 3_910_000, orders: 503, voided: 9 },
  { id: "br_maadi", name: "Maadi", revenue: 3_240_000, orders: 441, voided: 11 },
  { id: "br_heliopolis", name: "Heliopolis", revenue: 2_680_000, orders: 388, voided: 7 },
  { id: "br_zayed", name: "Sheikh Zayed", revenue: 1_950_000, orders: 271, voided: 5 },
];

export const MOCK_ORG: Org = {
  id: MOCK_ORG_ID,
  name: "Madar Coffee Co.",
  slug: "madar-coffee",
  currency_code: "EGP",
  tax_rate: 0.14,
  tax_inclusive: false,
  service_charge_rate: 0,
  service_charge_taxable: true,
  require_table_for_orders: false,
  // "Who's serving?": the business asks nobody; Zamalek has its own rule.
  serve_pick: "off",
  // D7: channel-wide prices are not charged online until the owner turns this on.
  charge_channel_prices: false,
  timezone: "Africa/Cairo",
  logo_url: null,
  receipt_footer: "Thank you — see you again soon.",
  is_active: true,
  plan: "paid",
  signup_source: "admin",
  custom_branding: true,
  modules: ["pos", "dawam"],
  social_links: {
    instagram: "https://instagram.com/madarcoffee",
    whatsapp: "https://wa.me/201000000000",
    website: "https://madar-coffee.example",
  },
};

export const MOCK_BRANCHES: Branch[] = BRANCH_SEEDS.map((b) => ({
  id: b.id,
  org_id: MOCK_ORG_ID,
  name: b.name,
  kind: "branch",
  is_active: true,
  address: `${b.name}, Cairo`,
  phone: "+20 2 0000 0000",
  timezone: "Africa/Cairo",
  geo_radius_meters: 200,
  latitude: 30.05,
  longitude: 31.23,
  org_logo_url: null,
  printer_brand: null,
  printer_ip: null,
  printer_port: null,
  old_bill_hours: 3,
  standard_float: null,
  // Zamalek runs one shared till: it asks who is serving at Charge.
  ...servePickFields(b.id === "br_zamalek" ? "at_charge" : null),
  created_at: "2026-01-04T08:00:00Z",
  updated_at: NOW_ISO,
}));

/**
 * A branch's "Who's serving?" fields as the server sends them: its own rule
 * (`null` follows the business), the rule that applies, and the legacy flag
 * (true when a till asks at all).
 */
export function servePickFields(own: ServePick | null): Pick<Branch, "serve_pick" | "serve_pick_effective" | "pick_teller_at_checkout"> {
  const effective = own ?? MOCK_ORG.serve_pick ?? "off";
  return { serve_pick: own, serve_pick_effective: effective, pick_teller_at_checkout: effective !== "off" };
}

const COMPARISON_BRANCHES: BranchComparison[] = BRANCH_SEEDS.map((b) => ({
  branch_id: b.id,
  branch_name: b.name,
  total_revenue: b.revenue,
  total_orders: b.orders,
  voided_orders: b.voided,
  avg_order_value: Math.round(b.revenue / b.orders),
  void_rate_pct: Math.round((b.voided / b.orders) * 1000) / 10,
  revenue_by_method: methodSplit(b.revenue),
}));

export const MOCK_COMPARISON: OrgComparisonReport = {
  org_id: MOCK_ORG_ID,
  from: "2026-05-18",
  to: "2026-06-16",
  branches: COMPARISON_BRANCHES,
};

/** 30 daily points with weekly seasonality + a gentle upward trend (deterministic). */
export const MOCK_TIMESERIES: TimeseriesPoint[] = Array.from({ length: 30 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 4, 18) + i * 86_400_000);
  const dow = date.getUTCDay(); // 0 Sun .. 6 Sat
  const weekend = dow === 5 || dow === 6 ? 1.22 : dow === 4 ? 1.1 : 1; // Thu/Fri/Sat busier
  const trend = 1 + i * 0.006;
  const wobble = 1 + 0.06 * Math.sin(i * 1.1);
  const revenue = Math.round(495_000 * weekend * trend * wobble);
  const orders = Math.round(revenue / 7_850);
  return {
    period: date.toISOString().slice(0, 10),
    revenue,
    orders,
    voided: Math.max(0, Math.round(orders * 0.018)),
    discount: Math.round(revenue * 0.04),
    tax: Math.round(revenue * 0.14),
    revenue_by_method: {},
    line_items: Math.round(orders * 2.3),
    addons: Math.round(orders * 0.6),
  };
});

// Typical café pattern: morning rush, lunch dip, afternoon pick-up, quiet night.
const PEAK_WEIGHTS = [0,0,0,0,0,0.02,0.04,0.12,0.18,0.15,0.1,0.08,0.14,0.1,0.08,0.12,0.11,0.09,0.07,0.05,0.03,0.02,0.01,0];
const MOCK_DEMO_DAYS = 30;
const _ph_raw = PEAK_WEIGHTS.map((w) => {
  const revenue = Math.round(w * 14_500_000);
  return { revenue, orders: Math.round(revenue / 7_850) };
});
const _ph_total_rev = _ph_raw.reduce((s, r) => s + r.revenue, 0);
const _ph_total_ord = _ph_raw.reduce((s, r) => s + r.orders, 0);
export const MOCK_PEAK_HOURS: PeakHourPoint[] = _ph_raw.map((r, hour) => ({
  hour,
  revenue: r.revenue,
  orders: r.orders,
  voided: Math.round(r.orders * 0.018),
  discount: Math.round(r.revenue * 0.04),
  tax: Math.round(r.revenue * 0.14),
  line_items: Math.round(r.orders * 2.3),
  addons: Math.round(r.orders * 0.6),
  avg_revenue_per_day: Math.round(r.revenue / MOCK_DEMO_DAYS),
  avg_orders_per_day: r.orders / MOCK_DEMO_DAYS,
  revenue_pct: _ph_total_rev > 0 ? Math.round(r.revenue / _ph_total_rev * 1000) / 10 : 0,
  orders_pct: _ph_total_ord > 0 ? Math.round(r.orders / _ph_total_ord * 1000) / 10 : 0,
}));

// Weekend-heavy café pattern: Sun=0 .. Sat=6, Fri/Sat busiest.
const WEEKDAY_WEIGHTS = [0.14, 0.11, 0.11, 0.12, 0.13, 0.19, 0.2];
const MOCK_DEMO_WEEKS = MOCK_DEMO_DAYS / 7;
const _pd_raw = WEEKDAY_WEIGHTS.map((w) => {
  const revenue = Math.round(w * 14_500_000);
  return { revenue, orders: Math.round(revenue / 7_850) };
});
const _pd_total_rev = _pd_raw.reduce((s, r) => s + r.revenue, 0);
const _pd_total_ord = _pd_raw.reduce((s, r) => s + r.orders, 0);
export const MOCK_PEAK_DAYS: PeakDayPoint[] = _pd_raw.map((r, day_of_week) => ({
  day_of_week,
  revenue: r.revenue,
  orders: r.orders,
  voided: Math.round(r.orders * 0.018),
  discount: Math.round(r.revenue * 0.04),
  tax: Math.round(r.revenue * 0.14),
  line_items: Math.round(r.orders * 2.3),
  addons: Math.round(r.orders * 0.6),
  avg_revenue_per_day: Math.round(r.revenue / MOCK_DEMO_WEEKS),
  avg_orders_per_day: r.orders / MOCK_DEMO_WEEKS,
  revenue_pct: _pd_total_rev > 0 ? Math.round(r.revenue / _pd_total_rev * 1000) / 10 : 0,
  orders_pct: _pd_total_ord > 0 ? Math.round(r.orders / _pd_total_ord * 1000) / 10 : 0,
}));

/**
 * The Items table's "Avg extra" fields (`menu_total`, `extras_total`,
 * `avg_extra`, piastres), as the backend sends them: the menu price of the
 * sizes sold, what was charged on top (add-ons, swaps, options), and that per
 * unit, rounded.
 */
const withExtras = <T extends { quantity_sold: number }>(row: T, menuTotal: number, extrasTotal: number) => ({
  ...row,
  menu_total: menuTotal,
  extras_total: extrasTotal,
  avg_extra: Math.round(extrasTotal / row.quantity_sold),
});

// Top sellers + sales-by-category for the analytics overview tab + leaderboards,
// ranked as the backend ranks them: quantity, then revenue, then name.
const TOP_ITEMS = [
  withExtras({ menu_item_id: "mi_latte", item_name: "Latte", item_name_translations: { ar: "لاتيه" }, quantity_sold: 142, revenue: 852_000 }, 852_000, 106_500),
  withExtras({ menu_item_id: "mi_cappuccino", item_name: "Cappuccino", item_name_translations: { ar: "كابوتشينو" }, quantity_sold: 98, revenue: 539_000 }, 539_000, 41_650),
  withExtras({ menu_item_id: "mi_americano", item_name: "Americano", item_name_translations: { ar: "أمريكانو" }, quantity_sold: 89, revenue: 400_500 }, 400_500, 17_800),
  withExtras({ menu_item_id: "mi_frappuccino", item_name: "Frappuccino", item_name_translations: { ar: "فرابيتشينو" }, quantity_sold: 67, revenue: 569_500 }, 569_500, 67_000),
  withExtras({ menu_item_id: "mi_cheesecake", item_name: "Cheesecake", item_name_translations: { ar: "تشيز كيك" }, quantity_sold: 62, revenue: 558_000 }, 558_000, 0),
  withExtras({ menu_item_id: "mi_flatwhite", item_name: "Flat White", item_name_translations: { ar: "فلات وايت" }, quantity_sold: 54, revenue: 351_000 }, 351_000, 29_700),
  withExtras({ menu_item_id: "mi_matcha", item_name: "Matcha Latte", item_name_translations: { ar: "ماتشا لاتيه" }, quantity_sold: 34, revenue: 255_000 }, 255_000, 42_500),
];

/** Sold items outside the top list: the category breakdown lists every item sold (Iced Matcha is left out on purpose, so the Items table's "—" shows; the croissant has no extras fields, as from a server before them, so "Avg extra" shows "—"). */
const MORE_ITEMS = [
  withExtras({ menu_item_id: "mi_espresso", item_name: "Espresso", item_name_translations: { ar: "إسبريسو" }, quantity_sold: 76, revenue: 266_000 }, 266_000, 11_400),
  withExtras({ menu_item_id: "mi_icedlatte", item_name: "Iced Latte", item_name_translations: { ar: "لاتيه مثلج" }, quantity_sold: 58, revenue: 377_000 }, 377_000, 52_200),
  withExtras({ menu_item_id: "mi_coldbrew", item_name: "Cold Brew", item_name_translations: { ar: "كولد برو" }, quantity_sold: 41, revenue: 287_000 }, 287_000, 8_200),
  { menu_item_id: "mi_croissant", item_name: "Croissant", item_name_translations: { ar: "كرواسان" }, quantity_sold: 28, revenue: 126_000 },
];
const SOLD_ITEMS = [...TOP_ITEMS, ...MORE_ITEMS];

const CATEGORY_SALES = [
  {
    category_id: "cat_hot", category_name: "Hot Drinks", category_name_translations: { ar: "مشروبات ساخنة" },
    item_count: 6, quantity_sold: 487, revenue: 3_182_500,
    items: SOLD_ITEMS.filter((i) => ["mi_latte", "mi_cappuccino", "mi_americano", "mi_flatwhite", "mi_matcha", "mi_espresso"].includes(i.menu_item_id)),
  },
  {
    category_id: "cat_cold", category_name: "Cold Drinks", category_name_translations: { ar: "مشروبات باردة" },
    item_count: 4, quantity_sold: 198, revenue: 1_079_500,
    items: SOLD_ITEMS.filter((i) => ["mi_frappuccino", "mi_icedlatte", "mi_coldbrew"].includes(i.menu_item_id)),
  },
  {
    category_id: "cat_food", category_name: "Food", category_name_translations: { ar: "أكل" },
    item_count: 2, quantity_sold: 98, revenue: 558_000,
    items: SOLD_ITEMS.filter((i) => ["mi_cheesecake", "mi_croissant"].includes(i.menu_item_id)),
  },
];

/** Single-branch report (used when a branch is selected in the scope bar). */
export const MOCK_BRANCH_SALES: BranchSalesReport = {
  branch_id: "br_zamalek",
  branch_name: "Zamalek",
  total_revenue: 4_820_000,
  total_orders: 612,
  voided_orders: 14,
  subtotal: 4_228_070,
  total_tax: 591_930,
  total_discount: 192_800,
  revenue_by_method: methodSplit(4_820_000),
  by_category: CATEGORY_SALES,
  top_items: TOP_ITEMS,
  from: "2026-05-18",
  to: "2026-06-16",
};

const deliveryChannel = (channel: string, orders: number, revenue: number, fees: number, cancelled: number) => ({
  channel,
  orders,
  revenue,
  delivery_fees: fees,
  avg_order_value: orders ? Math.round(revenue / orders) : 0,
  cancelled_orders: cancelled,
});

const DELIVERY_CHANNELS = [
  deliveryChannel("in_mall", 312, 2_180_000, 156_000, 8),
  deliveryChannel("outside", 244, 1_940_000, 244_000, 11),
];

export const MOCK_DELIVERY_SALES: DeliverySalesReport = {
  from: "2026-05-18",
  to: "2026-06-16",
  total_orders: DELIVERY_CHANNELS.reduce((s, c) => s + c.orders, 0),
  total_revenue: DELIVERY_CHANNELS.reduce((s, c) => s + c.revenue, 0),
  total_delivery_fees: DELIVERY_CHANNELS.reduce((s, c) => s + c.delivery_fees, 0),
  cancelled_orders: DELIVERY_CHANNELS.reduce((s, c) => s + c.cancelled_orders, 0),
  avg_order_value: Math.round(
    DELIVERY_CHANNELS.reduce((s, c) => s + c.revenue, 0) /
      DELIVERY_CHANNELS.reduce((s, c) => s + c.orders, 0),
  ),
  channels: DELIVERY_CHANNELS,
};

// ── Menu ─────────────────────────────────────────────────────────────────────

export const MOCK_CATEGORIES = [
  { id: "cat_hot", org_id: MOCK_ORG_ID, name: "Hot Drinks", name_translations: { ar: "مشروبات ساخنة" }, image_url: null, display_order: 1, is_active: true },
  { id: "cat_cold", org_id: MOCK_ORG_ID, name: "Cold Drinks", name_translations: { ar: "مشروبات باردة" }, image_url: null, display_order: 2, is_active: true },
  { id: "cat_food", org_id: MOCK_ORG_ID, name: "Food", name_translations: { ar: "أكل" }, image_url: null, display_order: 3, is_active: true },
];

const ITEM_SEEDS = [
  { id: "mi_espresso", name: "Espresso", name_ar: "إسبريسو", cat: "cat_hot", price: 3_500 },
  { id: "mi_cappuccino", name: "Cappuccino", name_ar: "كابوتشينو", cat: "cat_hot", price: 5_500 },
  { id: "mi_latte", name: "Latte", name_ar: "لاتيه", cat: "cat_hot", price: 6_000 },
  { id: "mi_americano", name: "Americano", name_ar: "أمريكانو", cat: "cat_hot", price: 4_500 },
  { id: "mi_flatwhite", name: "Flat White", name_ar: "فلات وايت", cat: "cat_hot", price: 6_500 },
  { id: "mi_matcha", name: "Matcha Latte", name_ar: "ماتشا لاتيه", cat: "cat_hot", price: 7_500 },
  { id: "mi_coldbrew", name: "Cold Brew", name_ar: "كولد برو", cat: "cat_cold", price: 7_000 },
  { id: "mi_icedlatte", name: "Iced Latte", name_ar: "لاتيه مثلج", cat: "cat_cold", price: 6_500 },
  { id: "mi_icedmatcha", name: "Iced Matcha", name_ar: "ماتشا مثلجة", cat: "cat_cold", price: 8_000 },
  { id: "mi_frappuccino", name: "Frappuccino", name_ar: "فرابيتشينو", cat: "cat_cold", price: 8_500 },
  { id: "mi_croissant", name: "Croissant", name_ar: "كرواسان", cat: "cat_food", price: 4_500 },
  { id: "mi_cheesecake", name: "Cheesecake", name_ar: "تشيز كيك", cat: "cat_food", price: 9_000 },
];

/**
 * A stand-in product photo for the mock menu (an inline SVG, so no network):
 * a cup seen from above for drinks, a plate for food, on a warm ground. Dev
 * only; real menus carry asset groups.
 */
function mockPicture(cat: string, i: number): string {
  const ground = cat === "cat_food" ? ["#f3e3c7", "#e7c89b"] : cat === "cat_cold" ? ["#dbe9ee", "#a9c9d6"] : ["#efe0d2", "#d6b48f"];
  const fill = cat === "cat_food" ? "#c98b4a" : cat === "cat_cold" ? "#6f4a36" : ["#6b3f26", "#8a5a3c", "#b07d55"][i % 3];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${ground[0]}"/><stop offset="1" stop-color="${ground[1]}"/></linearGradient></defs>` +
    `<rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="32" r="19" fill="#fff" opacity=".92"/>` +
    `<circle cx="32" cy="32" r="13" fill="${fill}"/>` +
    (cat === "cat_food" ? "" : `<path d="M50 28h4a5 5 0 0 1 0 10h-4" fill="none" stroke="#fff" stroke-width="3"/>`) +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const MOCK_MENU_ITEMS = ITEM_SEEDS.map((s, i) => ({
  id: s.id,
  org_id: MOCK_ORG_ID,
  name: s.name,
  name_translations: { ar: s.name_ar },
  description: null,
  description_translations: {},
  base_price: s.price,
  category_id: s.cat,
  image_url: mockPicture(s.cat, i),
  is_active: true,
  // The latte and the cappuccino have sizes: the combo editor's per-size
  // surcharge grid, and the Items table's price range ("EGP 55.00–65.00").
  sizes:
    s.id === "mi_latte"
      ? [
          { label: "Regular", price_override: 6_000, is_active: true },
          { label: "Large", price_override: 7_500, is_active: true },
        ]
      : s.id === "mi_cappuccino"
        ? [
            { label: "Small", price_override: 5_500, is_active: true },
            { label: "Large", price_override: 6_500, is_active: true },
            { label: "Old jumbo", price_override: 9_900, is_active: false },
          ]
        : [],
  recipes: [],
  sku_costs: [],
}));

export const MOCK_MENU_CATALOG = {
  data: MOCK_MENU_ITEMS,
  total: MOCK_MENU_ITEMS.length,
  page: 1,
  per_page: 24,
  total_pages: 1,
};

export const MOCK_ADDON_ITEMS = [
  { id: "ai_oatmilk", org_id: MOCK_ORG_ID, name: "Oat Milk", name_translations: { ar: "حليب الشوفان" }, addon_type: "milk", default_price: 1_500, is_active: true },
  { id: "ai_almondmilk", org_id: MOCK_ORG_ID, name: "Almond Milk", name_translations: { ar: "حليب اللوز" }, addon_type: "milk", default_price: 1_500, is_active: true },
  { id: "ai_extrahot", org_id: MOCK_ORG_ID, name: "Extra Hot", name_translations: { ar: "حار جداً" }, addon_type: "temperature", default_price: 0, is_active: true },
  { id: "ai_vanilla", org_id: MOCK_ORG_ID, name: "Vanilla Syrup", name_translations: { ar: "شراب الفانيليا" }, addon_type: "syrup", default_price: 1_000, is_active: true },
  { id: "ai_caramel", org_id: MOCK_ORG_ID, name: "Caramel Syrup", name_translations: { ar: "شراب الكراميل" }, addon_type: "syrup", default_price: 1_000, is_active: true },
  { id: "ai_hazelnut", org_id: MOCK_ORG_ID, name: "Hazelnut Syrup", name_translations: { ar: "شراب البندق" }, addon_type: "syrup", default_price: 1_000, is_active: true },
  { id: "ai_extrashot", org_id: MOCK_ORG_ID, name: "Extra Shot", name_translations: { ar: "شوت إضافي" }, addon_type: "shot", default_price: 2_000, is_active: true },
];

// ── Public ordering menu (delivery shape) ─────────────────────────────────────
// The customer-facing menu the public ordering app fetches. Items are shaped as
// DeliveryMenuItem (price/sizes/allowed_addon_ids) and addons as the global
// DeliveryAddonOption catalog, so the menu, the item customizer (sizes + add-ons)
// and the cart all render with real data.

const ITEM_DESCRIPTIONS: Record<string, { en: string; ar: string }> = {
  mi_espresso: { en: "A short, intense single origin shot.", ar: "شوت مركّز من حبوب أحادية المصدر." },
  mi_cappuccino: { en: "Espresso, steamed milk and a velvet foam cap.", ar: "إسبريسو وحليب مبخّر ورغوة ناعمة." },
  mi_latte: { en: "Smooth espresso with silky steamed milk.", ar: "إسبريسو ناعم مع حليب مبخّر حريري." },
  mi_americano: { en: "Espresso lengthened with hot water.", ar: "إسبريسو ممدود بالماء الساخن." },
  mi_flatwhite: { en: "Double ristretto under thin micro-foam.", ar: "ريستريتو مزدوج تحت رغوة رفيعة." },
  mi_matcha: { en: "Stone-ground matcha whisked with milk.", ar: "ماتشا مطحونة مخفوقة بالحليب." },
  mi_coldbrew: { en: "Steeped 18 hours, smooth and low-acid.", ar: "منقوع ١٨ ساعة، ناعم وقليل الحموضة." },
  mi_icedlatte: { en: "Espresso over cold milk and ice.", ar: "إسبريسو فوق حليب بارد وثلج." },
  mi_icedmatcha: { en: "Iced matcha over chilled milk.", ar: "ماتشا مثلجة فوق حليب بارد." },
  mi_frappuccino: { en: "Blended iced coffee, lightly sweet.", ar: "قهوة مثلجة مخفوقة، حلاوة خفيفة." },
  mi_croissant: { en: "All-butter, baked fresh each morning.", ar: "بالزبدة، يُخبز طازجًا كل صباح." },
  mi_cheesecake: { en: "New York style, dense and creamy.", ar: "على الطريقة النيويوركية، كثيف وكريمي." },
};

const DELIVERY_ADDONS = [
  { addon_item_id: "ai_oatmilk", is_available: true, name: "Oat Milk", name_translations: { ar: "حليب الشوفان" }, price: 1_500, type: "milk_type" },
  { addon_item_id: "ai_almondmilk", is_available: true, name: "Almond Milk", name_translations: { ar: "حليب اللوز" }, price: 1_500, type: "milk_type" },
  { addon_item_id: "ai_extrashot", is_available: true, name: "Extra Shot", name_translations: { ar: "شوت إضافي" }, price: 2_000, type: "coffee_type" },
  { addon_item_id: "ai_vanilla", is_available: true, name: "Vanilla Syrup", name_translations: { ar: "شراب الفانيليا" }, price: 1_000, type: "extra" },
  { addon_item_id: "ai_caramel", is_available: true, name: "Caramel Syrup", name_translations: { ar: "شراب الكراميل" }, price: 1_000, type: "extra" },
  { addon_item_id: "ai_hazelnut", is_available: true, name: "Hazelnut Syrup", name_translations: { ar: "شراب البندق" }, price: 1_000, type: "extra" },
];

const DRINK_ADDONS = DELIVERY_ADDONS.map((a) => a.addon_item_id);

const DELIVERY_MENU_ITEMS = MOCK_MENU_ITEMS.map((m) => {
  const isDrink = m.category_id === "cat_hot" || m.category_id === "cat_cold";
  return {
    id: m.id,
    name: m.name,
    name_translations: m.name_translations,
    description: ITEM_DESCRIPTIONS[m.id]?.en ?? null,
    description_translations: { ar: ITEM_DESCRIPTIONS[m.id]?.ar ?? "" },
    image_url: null,
    category_id: m.category_id,
    price: m.base_price,
    sizes: isDrink
      ? [
          { label: "Small", price: Math.max(0, m.base_price - 1_000) },
          { label: "Medium", price: m.base_price },
          { label: "Large", price: m.base_price + 1_500 },
        ]
      : [],
    allowed_addon_ids: isDrink ? DRINK_ADDONS : [],
    default_milk_addon_id: null,
    optionals: [],
  };
});

export const MOCK_PUBLIC_MENU = {
  categories: MOCK_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    name_translations: c.name_translations,
    image_url: null,
    items: DELIVERY_MENU_ITEMS.filter((i) => i.category_id === c.id),
  })),
  items: DELIVERY_MENU_ITEMS,
  addons: DELIVERY_ADDONS,
  discount: null,
};

// ── Orders ───────────────────────────────────────────────────────────────────

const MOCK_ORDER_SUMMARY: OrderSummary = {
  revenue: 16_600_000,
  completed: 2215,
  voided: 46,
  discounts: 640_000,
  tips: 0,
  delivery_fees: 400_000,
  delivery_orders: 556,
  delivery_revenue: 4_120_000,
  in_mall_orders: 312,
  in_mall_revenue: 2_180_000,
  in_mall_fees: 156_000,
  outside_orders: 244,
  outside_revenue: 1_940_000,
  outside_fees: 244_000,
};

interface OrderSeed {
  ref: string;
  num: number;
  teller: string;
  /** Picked at checkout on Zamalek's shared till (`sold_by`); absent = nobody was picked. */
  soldBy?: string;
  status: "completed" | "voided";
  method: string;
  type: "dine_in" | "delivery";
  channel?: "in_mall" | "outside";
  total: number;
  minsAgo: number;
}

const ORDER_SEEDS: OrderSeed[] = [
  { ref: "ZM-260616-0042", num: 42, teller: "Mona Adel", soldBy: "Karim Saleh", status: "completed", method: "cash", type: "dine_in", total: 14_500, minsAgo: 6 },
  { ref: "ZM-260616-0041", num: 41, teller: "Karim Saleh", status: "completed", method: "card", type: "delivery", channel: "outside", total: 21_900, minsAgo: 18 },
  { ref: "ZM-260616-0040", num: 40, teller: "Mona Adel", soldBy: "Mona Adel", status: "completed", method: "talabat_online", type: "delivery", channel: "in_mall", total: 18_750, minsAgo: 35 },
  { ref: "ZM-260616-0039", num: 39, teller: "Youssef Nabil", status: "voided", method: "cash", type: "dine_in", total: 9_200, minsAgo: 52 },
  { ref: "ZM-260616-0038", num: 38, teller: "Karim Saleh", soldBy: "Youssef Nabil", status: "completed", method: "digital_wallet", type: "dine_in", total: 27_300, minsAgo: 74 },
  { ref: "ZM-260616-0037", num: 37, teller: "Mona Adel", status: "completed", method: "talabat_cash", type: "delivery", channel: "outside", total: 16_400, minsAgo: 96 },
  { ref: "ZM-260616-0036", num: 36, teller: "Youssef Nabil", status: "completed", method: "card", type: "dine_in", total: 11_850, minsAgo: 121 },
  { ref: "ZM-260616-0035", num: 35, teller: "Karim Saleh", status: "completed", method: "cash", type: "dine_in", total: 8_600, minsAgo: 158 },
];

const BASE_MS = Date.UTC(2026, 5, 16, 9, 24, 0);
const tellerIdOf = (name: string) => `tel_${name.split(" ")[0].toLowerCase()}`;

const MOCK_ORDERS = ORDER_SEEDS.map((o) => {
  const subtotal = Math.round(o.total / 1.14);
  const tax = o.total - subtotal;
  const created = new Date(BASE_MS - o.minsAgo * 60_000).toISOString();
  return {
    id: `ord_${o.num}`,
    branch_id: "br_zamalek",
    shift_id: "shift_demo",
    teller_id: tellerIdOf(o.teller),
    teller_name: o.teller,
    sold_by: o.soldBy ? tellerIdOf(o.soldBy) : null,
    sold_by_name: o.soldBy ?? null,
    order_number: o.num,
    order_ref: o.ref,
    status: o.status,
    payment_method: o.method,
    order_type: o.type,
    delivery_channel: o.channel ?? null,
    delivery_fee: o.type === "delivery" ? 2_000 : 0,
    subtotal,
    tax_amount: tax,
    discount_amount: 0,
    discount_value: 0,
    total_amount: o.total,
    created_at: created,
    updated_at: created,
  } as unknown as Order;
});

/**
 * `GET /orders/{id}` for a seeded list order: the list row with one line, so
 * the detail sheet opens on every row (who sold it, who was signed in).
 */
export function mockOrderDetail(orderId: string): OrderFull | null {
  const o = MOCK_ORDERS.find((x) => x.id === orderId);
  if (!o) return null;
  return {
    ...o,
    payment_legs: [],
    payments: [],
    items: [
      {
        id: `oi_${o.id}`, order_id: o.id, menu_item_id: "mi_latte", item_name: "Latte", name_translations: { ar: "لاتيه" },
        size_label: null, quantity: 1, unit_price: o.subtotal, line_total: o.subtotal, line_cost: null,
        addons: [], optionals: [], deductions_snapshot: [],
      },
    ],
  } as unknown as OrderFull;
}

export const MOCK_ORDERS_PAGE: PaginatedOrders = {
  data: MOCK_ORDERS,
  total: 2215,
  page: 1,
  per_page: 20,
  total_pages: 111,
  summary: MOCK_ORDER_SUMMARY,
};

// ── Inventory ─────────────────────────────────────────────────────────────────

/**
 * Ingredient catalog (OrgIngredient[]). `category` resolves to a readable label
 * via the existing `inventory.catalog.cat_*` i18n keys — only "general", "milk"
 * and "coffee_bean" have translations, so we stick to those three (Milk, Coffee
 * bean, General) rather than inventing keys the bundle can't translate.
 */

/** IngredientCategory[] — the org's ingredient categories (`milk` / `coffee_bean` carry swap semantics). */
export const MOCK_INGREDIENT_CATEGORIES = [
  { id: "icat_general", org_id: MOCK_ORG_ID, slug: "general", name: "General", sort_order: 0, ingredient_count: 5, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "icat_milk", org_id: MOCK_ORG_ID, slug: "milk", name: "Milk", sort_order: 10, ingredient_count: 3, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "icat_coffee", org_id: MOCK_ORG_ID, slug: "coffee_bean", name: "Coffee bean", sort_order: 10, ingredient_count: 1, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
];
const CAT_BY_SLUG = Object.fromEntries(MOCK_INGREDIENT_CATEGORIES.map((c) => [c.slug, c]));

export const MOCK_INGREDIENT_CATALOG = [
  { id: "ing_milk", org_id: MOCK_ORG_ID, name: "Whole Milk", name_translations: { ar: "حليب كامل الدسم" }, category_id: CAT_BY_SLUG["milk"].id, category_slug: "milk", category_name: CAT_BY_SLUG["milk"].name, unit: "l", cost_per_unit: 1_800, density_g_per_ml: null, pack_size: 12, pack_unit: "case", yield_pct: null, par_level: 10, supplier_id: "sup_dairy", supplier_name: "Cairo Dairy Co.", description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "ing_coffee", org_id: MOCK_ORG_ID, name: "Espresso Beans", name_translations: { ar: "حبوب إسبريسو" }, category_id: CAT_BY_SLUG["coffee_bean"].id, category_slug: "coffee_bean", category_name: CAT_BY_SLUG["coffee_bean"].name, unit: "kg", cost_per_unit: 45_000, density_g_per_ml: null, pack_size: 6, pack_unit: "case", yield_pct: null, par_level: 2, supplier_id: "sup_coffee", supplier_name: "Premium Roasters", description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "ing_cream", org_id: MOCK_ORG_ID, name: "Heavy Cream", name_translations: { ar: "كريمة ثقيلة" }, category_id: CAT_BY_SLUG["milk"].id, category_slug: "milk", category_name: CAT_BY_SLUG["milk"].name, unit: "l", cost_per_unit: 3_200, density_g_per_ml: null, pack_size: null, pack_unit: null, yield_pct: null, par_level: 5, supplier_id: "sup_dairy", supplier_name: "Cairo Dairy Co.", description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "ing_oatmilk", org_id: MOCK_ORG_ID, name: "Oat Milk", name_translations: { ar: "حليب الشوفان" }, category_id: CAT_BY_SLUG["milk"].id, category_slug: "milk", category_name: CAT_BY_SLUG["milk"].name, unit: "l", cost_per_unit: 4_500, density_g_per_ml: null, pack_size: null, pack_unit: null, yield_pct: null, par_level: 4, supplier_id: null, supplier_name: null, description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "ing_sugar", org_id: MOCK_ORG_ID, name: "Sugar", name_translations: { ar: "سكر" }, category_id: CAT_BY_SLUG["general"].id, category_slug: "general", category_name: CAT_BY_SLUG["general"].name, unit: "kg", cost_per_unit: 800, density_g_per_ml: null, pack_size: 25, pack_unit: "sack", yield_pct: null, par_level: 5, supplier_id: "sup_dry", supplier_name: "Dry Goods Dist.", description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "ing_vanilla", org_id: MOCK_ORG_ID, name: "Vanilla Syrup", name_translations: { ar: "شراب الفانيليا" }, category_id: CAT_BY_SLUG["general"].id, category_slug: "general", category_name: CAT_BY_SLUG["general"].name, unit: "l", cost_per_unit: 12_000, density_g_per_ml: null, pack_size: null, pack_unit: null, yield_pct: null, par_level: 2, supplier_id: "sup_dry", supplier_name: "Dry Goods Dist.", description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "ing_caramel", org_id: MOCK_ORG_ID, name: "Caramel Syrup", name_translations: { ar: "شراب الكراميل" }, category_id: CAT_BY_SLUG["general"].id, category_slug: "general", category_name: CAT_BY_SLUG["general"].name, unit: "l", cost_per_unit: 11_500, density_g_per_ml: null, pack_size: null, pack_unit: null, yield_pct: null, par_level: 2, supplier_id: "sup_dry", supplier_name: "Dry Goods Dist.", description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "ing_cocoa", org_id: MOCK_ORG_ID, name: "Cocoa Powder", name_translations: { ar: "مسحوق الكاكاو" }, category_id: CAT_BY_SLUG["general"].id, category_slug: "general", category_name: CAT_BY_SLUG["general"].name, unit: "kg", cost_per_unit: 9_500, density_g_per_ml: null, pack_size: null, pack_unit: null, yield_pct: null, par_level: 1, supplier_id: "sup_dry", supplier_name: "Dry Goods Dist.", description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "ing_matcha", org_id: MOCK_ORG_ID, name: "Matcha Powder", name_translations: { ar: "مسحوق الماتشا" }, category_id: CAT_BY_SLUG["general"].id, category_slug: "general", category_name: CAT_BY_SLUG["general"].name, unit: "kg", cost_per_unit: 85_000, density_g_per_ml: null, pack_size: null, pack_unit: null, yield_pct: null, par_level: 0.5, supplier_id: null, supplier_name: null, description: null, is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
];

/** On-hand quantity per ingredient (deterministic), keyed by org_ingredient_id. */
const STOCK_LEVELS: Record<string, number> = {
  ing_milk: 8, ing_coffee: 14.5, ing_cream: 6.2, ing_oatmilk: 3, ing_sugar: 22,
  ing_vanilla: 1.4, ing_caramel: 5.1, ing_cocoa: 2.3, ing_matcha: 0.35,
};

/** BranchStockRow[] — every catalog ingredient as seen from one branch. */
export const MOCK_BRANCH_STOCK = MOCK_INGREDIENT_CATALOG.map((ing) => {
  const stock = STOCK_LEVELS[ing.id] ?? 0;
  const par = ing.par_level;
  return {
    branch_id: "br_zamalek",
    org_ingredient_id: ing.id,
    ingredient_name: ing.name,
    unit: ing.unit,
    category_id: ing.category_id,
    category_slug: ing.category_slug,
    category_name: ing.category_name,
    description: null,
    cost_per_unit: ing.cost_per_unit,
    on_hand: stock,
    par_min: par,
    par_max: par * 4,
    below_par: par > 0 && stock <= par,
    last_counted_at: "2026-06-15T19:30:00Z",
    last_movement_at: "2026-06-16T09:10:00Z",
    has_activity: true,
  };
});

/** InventoryValuationReport — value = current_stock × cost_per_unit (piastres). */
const VALUATION_ITEMS = MOCK_INGREDIENT_CATALOG.map((ing) => {
  const stock = STOCK_LEVELS[ing.id] ?? 0;
  const value = ing.cost_per_unit != null ? Math.round(stock * ing.cost_per_unit) : null;
  return { org_ingredient_id: ing.id, ingredient_name: ing.name, unit: ing.unit, on_hand: stock, cost_per_unit: ing.cost_per_unit, value };
});

export const MOCK_INVENTORY_VALUATION = {
  total_value: VALUATION_ITEMS.reduce((s, i) => s + (i.value ?? 0), 0),
  unknown_cost_count: 0,
  items: VALUATION_ITEMS,
};

/** Low-stock alert rows: the branch items at/under their reorder point. */
export const MOCK_LOW_STOCK = MOCK_BRANCH_STOCK.filter((i) => i.below_par).map((i) => ({
  branch_id: i.branch_id, branch_name: "Zamalek", org_ingredient_id: i.org_ingredient_id, ingredient_name: i.ingredient_name, unit: i.unit,
  on_hand: i.on_hand, par_min: i.par_min, par_max: i.par_max, suggested_qty: Math.max((i.par_max ?? i.par_min) - i.on_hand, 0),
  supplier_id: MOCK_INGREDIENT_CATALOG.find((c) => c.id === i.org_ingredient_id)?.supplier_id ?? null,
  supplier_name: MOCK_INGREDIENT_CATALOG.find((c) => c.id === i.org_ingredient_id)?.supplier_name ?? null,
}));

/** ConsumptionRow[] — ingredient usage over the period (org roll-up). */
export const MOCK_CONSUMPTION = [
  { org_ingredient_id: "ing_milk", ingredient_name: "Whole Milk", unit: "l", consumed_qty: 218.4, consumed_value: 393_120 },
  { org_ingredient_id: "ing_coffee", ingredient_name: "Espresso Beans", unit: "kg", consumed_qty: 31.6, consumed_value: 1_422_000 },
  { org_ingredient_id: "ing_cream", ingredient_name: "Heavy Cream", unit: "l", consumed_qty: 24.8, consumed_value: 79_360 },
  { org_ingredient_id: "ing_oatmilk", ingredient_name: "Oat Milk", unit: "l", consumed_qty: 18.5, consumed_value: 83_250 },
  { org_ingredient_id: "ing_sugar", ingredient_name: "Sugar", unit: "kg", consumed_qty: 41.2, consumed_value: 32_960 },
  { org_ingredient_id: "ing_vanilla", ingredient_name: "Vanilla Syrup", unit: "l", consumed_qty: 6.4, consumed_value: 76_800 },
  { org_ingredient_id: "ing_caramel", ingredient_name: "Caramel Syrup", unit: "l", consumed_qty: 4.1, consumed_value: 47_150 },
  { org_ingredient_id: "ing_matcha", ingredient_name: "Matcha Powder", unit: "kg", consumed_qty: 1.18, consumed_value: 100_300 },
];

/** ShrinkageRow[] — losses surfaced by finalized counts. */
export const MOCK_SHRINKAGE = [
  { org_ingredient_id: "ing_milk", ingredient_name: "Whole Milk", unit: "l", reason: "spoilage", shrinkage_qty: 4.5, shrinkage_value: 8_100 },
  { org_ingredient_id: "ing_coffee", ingredient_name: "Espresso Beans", unit: "kg", reason: "miscount", shrinkage_qty: 0.8, shrinkage_value: 36_000 },
  { org_ingredient_id: "ing_cream", ingredient_name: "Heavy Cream", unit: "l", reason: "breakage", shrinkage_qty: 1.2, shrinkage_value: 3_840 },
  { org_ingredient_id: "ing_matcha", ingredient_name: "Matcha Powder", unit: "kg", reason: "theft", shrinkage_qty: 0.05, shrinkage_value: 4_250 },
];

/** WasteReportRow[] — logged waste over the period. */
export const MOCK_WASTE = [
  { org_ingredient_id: "ing_milk", ingredient_name: "Whole Milk", unit: "l", reason: "expired", waste_qty: 3.0, waste_value: 5_400 },
  { org_ingredient_id: "ing_cream", ingredient_name: "Heavy Cream", unit: "l", reason: "spoiled", waste_qty: 0.9, waste_value: 2_880 },
  { org_ingredient_id: "ing_oatmilk", ingredient_name: "Oat Milk", unit: "l", reason: "damaged", waste_qty: 1.0, waste_value: 4_500 },
  { org_ingredient_id: "ing_vanilla", ingredient_name: "Vanilla Syrup", unit: "l", reason: "overproduction", waste_qty: 0.3, waste_value: 3_600 },
];

export const MOCK_SUPPLIERS = [
  { id: "sup_dairy", org_id: MOCK_ORG_ID, name: "Cairo Dairy Co.", contact_name: "Ahmed Hassan", email: "ahmed@cairodairy.eg", phone: "+20 2 1234 5678", is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "sup_coffee", org_id: MOCK_ORG_ID, name: "Premium Roasters", contact_name: "Sara Nour", email: "orders@premiumroasters.eg", phone: "+20 100 987 6543", is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "sup_dry", org_id: MOCK_ORG_ID, name: "Dry Goods Dist.", contact_name: "Omar Fathy", email: "sales@drygoods.eg", phone: "+20 2 2468 1357", is_active: true, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
  { id: "sup_pkg", org_id: MOCK_ORG_ID, name: "Pack & Cup Supplies", contact_name: "Lena Adib", email: "hello@packcup.eg", phone: "+20 100 222 4488", is_active: false, created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO },
];

/**
 * Purchase orders (PurchaseOrder[]). Mix of statuses; the page makes the
 * "ordered" / "partially_received" / "draft" POs receive-able (a Receive button
 * is shown), and shows coloured status badges for received/cancelled.
 */
export const MOCK_PURCHASE_ORDERS = [
  { id: "po_2041", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", branch_name: "Zamalek", supplier_id: "sup_coffee", supplier_name: "Premium Roasters", status: "ordered", reference: "PO-2041", note: "Monthly bean restock", expected_at: "2026-06-19T08:00:00Z", received_at: null, received_by: null, created_by: "Shawket Ibrahim", created_at: "2026-06-14T09:00:00Z", updated_at: "2026-06-14T09:00:00Z" },
  { id: "po_2040", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", branch_name: "Zamalek", supplier_id: "sup_dairy", supplier_name: "Cairo Dairy Co.", status: "partially_received", reference: "PO-2040", note: null, expected_at: "2026-06-16T07:00:00Z", received_at: null, received_by: null, created_by: "Mona Adel", created_at: "2026-06-12T10:30:00Z", updated_at: "2026-06-15T11:00:00Z" },
  { id: "po_2039", org_id: MOCK_ORG_ID, branch_id: "br_newcairo", branch_name: "New Cairo", supplier_id: "sup_dry", supplier_name: "Dry Goods Dist.", status: "draft", reference: "PO-2039", note: "Awaiting approval", expected_at: null, received_at: null, received_by: null, created_by: "Karim Saleh", created_at: "2026-06-15T14:20:00Z", updated_at: "2026-06-15T14:20:00Z" },
  { id: "po_2038", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", branch_name: "Zamalek", supplier_id: "sup_dairy", supplier_name: "Cairo Dairy Co.", status: "received", reference: "PO-2038", note: null, expected_at: "2026-06-08T07:00:00Z", received_at: "2026-06-08T08:12:00Z", received_by: "Mona Adel", created_by: "Mona Adel", created_at: "2026-06-05T09:00:00Z", updated_at: "2026-06-08T08:12:00Z" },
  { id: "po_2037", org_id: MOCK_ORG_ID, branch_id: "br_maadi", branch_name: "Maadi", supplier_id: "sup_coffee", supplier_name: "Premium Roasters", status: "cancelled", reference: "PO-2037", note: "Duplicate order", expected_at: null, received_at: null, received_by: null, created_by: "Youssef Nabil", created_at: "2026-06-03T12:00:00Z", updated_at: "2026-06-04T09:30:00Z" },
];

/** Line items per PO id (PurchaseOrderFull = PurchaseOrder + lines[]). */
export const MOCK_PO_LINES: Record<string, Array<Record<string, unknown>>> = {
  po_2041: [
    { id: "pol_1", purchase_order_id: "po_2041", org_ingredient_id: "ing_coffee", ingredient_name: "Espresso Beans", unit: "kg", purchase_unit: "case", units_per_purchase_unit: 6, quantity_ordered: 4, quantity_received: 0, unit_cost: 270_000, unit_cost_exact: 270_000, line_cost: 1_080_000 },
  ],
  po_2040: [
    { id: "pol_2", purchase_order_id: "po_2040", org_ingredient_id: "ing_milk", ingredient_name: "Whole Milk", unit: "l", purchase_unit: "case", units_per_purchase_unit: 12, quantity_ordered: 6, quantity_received: 4, unit_cost: 21_600, unit_cost_exact: 21_600, line_cost: 129_600 },
    { id: "pol_3", purchase_order_id: "po_2040", org_ingredient_id: "ing_cream", ingredient_name: "Heavy Cream", unit: "l", purchase_unit: "l", units_per_purchase_unit: 1, quantity_ordered: 12, quantity_received: 12, unit_cost: 3_200, unit_cost_exact: 3_200, line_cost: 38_400 },
  ],
  po_2039: [
    { id: "pol_4", purchase_order_id: "po_2039", org_ingredient_id: "ing_sugar", ingredient_name: "Sugar", unit: "kg", purchase_unit: "sack", units_per_purchase_unit: 25, quantity_ordered: 2, quantity_received: 0, unit_cost: 20_000, unit_cost_exact: 20_000, line_cost: 40_000 },
    { id: "pol_5", purchase_order_id: "po_2039", org_ingredient_id: "ing_vanilla", ingredient_name: "Vanilla Syrup", unit: "l", purchase_unit: "l", units_per_purchase_unit: 1, quantity_ordered: 4, quantity_received: 0, unit_cost: 12_000, unit_cost_exact: 12_000, line_cost: 48_000 },
  ],
  po_2038: [
    { id: "pol_6", purchase_order_id: "po_2038", org_ingredient_id: "ing_milk", ingredient_name: "Whole Milk", unit: "l", purchase_unit: "case", units_per_purchase_unit: 12, quantity_ordered: 8, quantity_received: 8, unit_cost: 21_600, unit_cost_exact: 21_600, line_cost: 172_800 },
  ],
  po_2037: [
    { id: "pol_7", purchase_order_id: "po_2037", org_ingredient_id: "ing_coffee", ingredient_name: "Espresso Beans", unit: "kg", purchase_unit: "case", units_per_purchase_unit: 6, quantity_ordered: 2, quantity_received: 0, unit_cost: 270_000, unit_cost_exact: 270_000, line_cost: 540_000 },
  ],
};

/** ReorderSuggestion[] — items at/under reorder, grouped by default supplier. */
export const MOCK_REORDER_SUGGESTIONS = [
  {
    supplier_id: "sup_dairy", supplier_name: "Cairo Dairy Co.",
    lines: [
      { org_ingredient_id: "ing_milk", ingredient_name: "Whole Milk", on_hand: 8, suggested_qty: 32, unit: "l" },
    ],
  },
  {
    supplier_id: null, supplier_name: null,
    lines: [
      { org_ingredient_id: "ing_oatmilk", ingredient_name: "Oat Milk", on_hand: 3, suggested_qty: 13, unit: "l" },
      { org_ingredient_id: "ing_matcha", ingredient_name: "Matcha Powder", on_hand: 0.35, suggested_qty: 1.65, unit: "kg" },
    ],
  },
];

/**
 * Stocktakes (Stocktake[]). One finalized count drives the variance report; a
 * couple more give the history table some body. No open/in_progress count so
 * the "All branches" list reads cleanly (the editor only shows per-branch).
 */
export const MOCK_STOCKTAKES = [
  { id: "stk_0610", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", branch_name: "Zamalek", status: "finalized", scope: { kind: "full" }, counted_items: 9, total_items: 9, note: "End-of-week full count", started_by: "usr_mona", started_by_name: "Mona Adel", finalized_by: "usr_mona", started_at: "2026-06-15T18:45:00Z", finalized_at: "2026-06-15T19:30:00Z", created_at: "2026-06-15T18:45:00Z" },
  { id: "stk_0608", org_id: MOCK_ORG_ID, branch_id: "br_newcairo", branch_name: "New Cairo", status: "finalized", scope: { kind: "full" }, counted_items: 9, total_items: 9, note: null, started_by: "usr_karim", started_by_name: "Karim Saleh", finalized_by: "usr_karim", started_at: "2026-06-08T20:00:00Z", finalized_at: "2026-06-08T20:40:00Z", created_at: "2026-06-08T20:00:00Z" },
  { id: "stk_0601", org_id: MOCK_ORG_ID, branch_id: "br_maadi", branch_name: "Maadi", status: "finalized", scope: { kind: "category", category_id: "icat_milk" }, counted_items: 3, total_items: 3, note: "Coffee + dairy only", started_by: "usr_youssef", started_by_name: "Youssef Nabil", finalized_by: "usr_youssef", started_at: "2026-06-01T19:10:00Z", finalized_at: "2026-06-01T19:35:00Z", created_at: "2026-06-01T19:10:00Z" },
];

/** VarianceReport for the finalized Zamalek count (stk_0610). */
const VARIANCE_ROWS = [
  { org_ingredient_id: "ing_milk", ingredient_name: "Whole Milk", unit: "l", category_name: "General", opening_qty: 12.5, book_qty: 12.5, counted_qty: 8.0, variance: -4.5, unit_cost: 1_800, variance_value: -8_100, variance_reason: "spoilage", is_flagged: true },
  { org_ingredient_id: "ing_coffee", ingredient_name: "Espresso Beans", unit: "kg", category_name: "General", opening_qty: 15.3, book_qty: 15.3, counted_qty: 14.5, variance: -0.8, unit_cost: 45_000, variance_value: -36_000, variance_reason: "miscount", is_flagged: true },
  { org_ingredient_id: "ing_cream", ingredient_name: "Heavy Cream", unit: "l", category_name: "General", opening_qty: 7.4, book_qty: 7.4, counted_qty: 6.2, variance: -1.2, unit_cost: 3_200, variance_value: -3_840, variance_reason: "breakage", is_flagged: true },
  { org_ingredient_id: "ing_sugar", ingredient_name: "Sugar", unit: "kg", category_name: "General", opening_qty: 21.0, book_qty: 21.0, counted_qty: 22.0, variance: 1.0, unit_cost: 800, variance_value: 800, variance_reason: null, is_flagged: false },
  { org_ingredient_id: "ing_oatmilk", ingredient_name: "Oat Milk", unit: "l", category_name: "General", opening_qty: 3.0, book_qty: 3.0, counted_qty: 3.0, variance: 0, unit_cost: 4_500, variance_value: 0, variance_reason: null, is_flagged: false },
  { org_ingredient_id: "ing_vanilla", ingredient_name: "Vanilla Syrup", unit: "l", category_name: "General", opening_qty: 1.4, book_qty: 1.4, counted_qty: 1.4, variance: 0, unit_cost: 12_000, variance_value: 0, variance_reason: null, is_flagged: false },
  { org_ingredient_id: "ing_matcha", ingredient_name: "Matcha Powder", unit: "kg", category_name: "General", opening_qty: 0.40, book_qty: 0.40, counted_qty: 0.35, variance: -0.05, unit_cost: 85_000, variance_value: -4_250, variance_reason: "theft", is_flagged: true },
];

export const MOCK_VARIANCE_REPORT = {
  stocktake_id: "stk_0610",
  rows: VARIANCE_ROWS,
  total_shrinkage_value: VARIANCE_ROWS.reduce((s, r) => s + (r.variance_value && r.variance_value < 0 ? -r.variance_value : 0), 0),
  total_overage_value: VARIANCE_ROWS.reduce((s, r) => s + (r.variance_value && r.variance_value > 0 ? r.variance_value : 0), 0),
  net_variance_value: VARIANCE_ROWS.reduce((s, r) => s + (r.variance_value ?? 0), 0),
  unknown_cost_count: 0,
  variance_threshold_pct: 5,
};

export const MOCK_INVENTORY_SETTINGS = { stocktake_variance_threshold_pct: 5 };

// ── Analytics: item & addon sales, teller stats ───────────────────────────────

/** CombinedItemSalesRow[] — units sold per item. */
export const MOCK_COMBINED_ITEM_SALES = [
  { item_id: "mi_latte", item_name: "Latte", item_name_translations: { ar: "لاتيه" }, standalone_qty: 142, total_qty: 142 },
  { item_id: "mi_cappuccino", item_name: "Cappuccino", item_name_translations: { ar: "كابوتشينو" }, standalone_qty: 98, total_qty: 98 },
  { item_id: "mi_americano", item_name: "Americano", item_name_translations: { ar: "أمريكانو" }, standalone_qty: 89, total_qty: 89 },
  { item_id: "mi_espresso", item_name: "Espresso", item_name_translations: { ar: "إسبريسو" }, standalone_qty: 76, total_qty: 76 },
  { item_id: "mi_frappuccino", item_name: "Frappuccino", item_name_translations: { ar: "فرابيتشينو" }, standalone_qty: 67, total_qty: 67 },
  { item_id: "mi_cheesecake", item_name: "Cheesecake", item_name_translations: { ar: "تشيز كيك" }, standalone_qty: 62, total_qty: 62 },
  { item_id: "mi_icedlatte", item_name: "Iced Latte", item_name_translations: { ar: "لاتيه مثلج" }, standalone_qty: 58, total_qty: 58 },
  { item_id: "mi_flatwhite", item_name: "Flat White", item_name_translations: { ar: "فلات وايت" }, standalone_qty: 54, total_qty: 54 },
  { item_id: "mi_coldbrew", item_name: "Cold Brew", item_name_translations: { ar: "كولد برو" }, standalone_qty: 41, total_qty: 41 },
  { item_id: "mi_matcha", item_name: "Matcha Latte", item_name_translations: { ar: "ماتشا لاتيه" }, standalone_qty: 34, total_qty: 34 },
  { item_id: "mi_croissant", item_name: "Croissant", item_name_translations: { ar: "كرواسان" }, standalone_qty: 28, total_qty: 28 },
  { item_id: "mi_icedmatcha", item_name: "Iced Matcha", item_name_translations: { ar: "ماتشا مثلجة" }, standalone_qty: 22, total_qty: 22 },
];

/** AddonSalesRow[] — add-on attach volume + revenue (piastres). */
export const MOCK_ADDON_SALES = [
  { addon_item_id: "ai_extrashot", addon_name: "Extra Shot", addon_name_translations: { ar: "شوت إضافي" }, addon_type: "shot", quantity_sold: 184, revenue: 368_000, group_id: "grp_coffee", group_name: "Coffee dose", group_name_translations: { ar: "جرعة البن" }, dose_ticks: 12_405, dose_decimals: 1, dose_unit: "g", dose_unit_ar: "جم" },
  { addon_item_id: "ai_oatmilk", addon_name: "Oat Milk", addon_name_translations: { ar: "حليب الشوفان" }, addon_type: "milk", quantity_sold: 121, revenue: 181_500, group_id: "grp_milk", group_name: "Milk", group_name_translations: { ar: "الحليب" } },
  { addon_item_id: "ai_vanilla", addon_name: "Vanilla Syrup", addon_name_translations: { ar: "شراب الفانيليا" }, addon_type: "syrup", quantity_sold: 96, revenue: 96_000 },
  { addon_item_id: "ai_caramel", addon_name: "Caramel Syrup", addon_name_translations: { ar: "شراب الكراميل" }, addon_type: "syrup", quantity_sold: 78, revenue: 78_000 },
  { addon_item_id: "ai_almondmilk", addon_name: "Almond Milk", addon_name_translations: { ar: "حليب اللوز" }, addon_type: "milk", quantity_sold: 64, revenue: 96_000, group_id: "grp_milk", group_name: "Milk", group_name_translations: { ar: "الحليب" } },
  { addon_item_id: "ai_hazelnut", addon_name: "Hazelnut Syrup", addon_name_translations: { ar: "شراب البندق" }, addon_type: "syrup", quantity_sold: 47, revenue: 47_000 },
];

/** TellerStats[] — per-teller revenue, orders, void rate, shifts. */
export const MOCK_TELLER_STATS = [
  { teller_id: "tel_mona", teller_name: "Mona Adel", orders: 248, revenue: 1_984_000, avg_order_value: 8_000, voided: 4, shifts: 22 },
  { teller_id: "tel_karim", teller_name: "Karim Saleh", orders: 213, revenue: 1_725_300, avg_order_value: 8_100, voided: 6, shifts: 20 },
  { teller_id: "tel_youssef", teller_name: "Youssef Nabil", orders: 167, revenue: 1_252_500, avg_order_value: 7_500, voided: 3, shifts: 18 },
  { teller_id: "tel_nour", teller_name: "Nour El-Sayed", orders: 134, revenue: 1_058_600, avg_order_value: 7_900, voided: 2, shifts: 15 },
  { teller_id: "tel_hossam", teller_name: "Hossam Ali", orders: 98, revenue: 740_900, avg_order_value: 7_560, voided: 5, shifts: 12 },
];

/** Reports ▸ Operations ▸ Waiters: dine-in orders carry a waiter; teller-direct and delivery ones don't. */
export const MOCK_WAITER_STATS = {
  total_orders: 612,
  attributed_orders: 388,
  waiters: [
    { waiter_id: "wtr_ahmed", waiter_name: "Ahmed Fathy", orders: 132, revenue: 1_188_000, avg_order_value: 9_000, line_items: 356, avg_items_per_order: 2.7, voided: 2 },
    { waiter_id: "wtr_salma", waiter_name: "Salma Hany", orders: 118, revenue: 1_003_000, avg_order_value: 8_500, line_items: 307, avg_items_per_order: 2.6, voided: 1 },
    { waiter_id: "wtr_omar", waiter_name: "Omar Tarek", orders: 84, revenue: 655_200, avg_order_value: 7_800, line_items: 193, avg_items_per_order: 2.3, voided: 3 },
    { waiter_id: "wtr_laila", waiter_name: "Laila Mostafa", orders: 54, revenue: 437_400, avg_order_value: 8_100, line_items: 130, avg_items_per_order: 2.4, voided: 0 },
  ],
};

// ── Branch overrides ────────────────────────────────────────────────────────────

/** Addon catalog page (PaginatedAddonItems) — mirrors MOCK_ADDON_ITEMS. */
export const MOCK_ADDON_CATALOG = {
  data: MOCK_ADDON_ITEMS.map((a) => ({
    id: a.id, org_id: MOCK_ORG_ID, name: a.name, name_translations: a.name_translations,
    addon_type: a.addon_type, default_price: a.default_price, is_active: a.is_active,
    primary_ingredient_id: null, ingredients: [],
    created_at: "2026-01-04T08:00:00Z", updated_at: NOW_ISO,
  })),
  total: MOCK_ADDON_ITEMS.length, page: 1, per_page: 24, total_pages: 1,
};

/** BranchMenuOverride[] for br_zamalek — several priced / hidden / size overrides. */
export const MOCK_BRANCH_MENU_OVERRIDES = [
  { branch_id: "br_zamalek", menu_item_id: "mi_latte", is_available: true, price_override: 6_500, sizes: [], updated_at: NOW_ISO },
  { branch_id: "br_zamalek", menu_item_id: "mi_cappuccino", is_available: true, price_override: 6_000, sizes: [{ size_label: "Large", price_override: 7_500 }], updated_at: NOW_ISO },
  { branch_id: "br_zamalek", menu_item_id: "mi_matcha", is_available: false, price_override: null, sizes: [], updated_at: NOW_ISO },
  { branch_id: "br_zamalek", menu_item_id: "mi_frappuccino", is_available: true, price_override: 9_000, sizes: [], updated_at: NOW_ISO },
  { branch_id: "br_zamalek", menu_item_id: "mi_cheesecake", is_available: false, price_override: null, sizes: [], updated_at: NOW_ISO },
];

/** BranchAddonOverride[] for br_zamalek. */
export const MOCK_BRANCH_ADDON_OVERRIDES = [
  { branch_id: "br_zamalek", addon_item_id: "ai_oatmilk", is_available: true, price_override: 2_000, updated_at: NOW_ISO },
  { branch_id: "br_zamalek", addon_item_id: "ai_hazelnut", is_available: false, price_override: null, updated_at: NOW_ISO },
];

// ── Shifts ──────────────────────────────────────────────────────────────────────

interface ShiftSeed {
  id: string; branch_id: string; branch_name: string; teller_id: string; teller: string;
  status: "open" | "closed" | "force_closed"; opening: number; declared: number | null; system: number | null;
  openedAt: string; closedAt: string | null; tillId: string; tillName: string; editedOpen?: boolean; origOpen?: number; editReason?: string;
}

const SHIFT_SEEDS: ShiftSeed[] = [
  { id: "shift_open_zam", branch_id: "br_zamalek", branch_name: "Zamalek", teller_id: "tel_mona", teller: "Mona Adel", status: "open", opening: 100_000, declared: null, system: null, openedAt: "2026-06-16T06:00:00Z", closedAt: null, tillId: "till_1", tillName: "Front drawer" },
  { id: "shift_zam_0615", branch_id: "br_zamalek", branch_name: "Zamalek", teller_id: "tel_karim", teller: "Karim Saleh", status: "closed", opening: 100_000, declared: 1_842_500, system: 1_844_000, openedAt: "2026-06-15T06:00:00Z", closedAt: "2026-06-15T22:10:00Z", tillId: "till_1", tillName: "Front drawer" },
  { id: "shift_nc_0615", branch_id: "br_newcairo", branch_name: "New Cairo", teller_id: "tel_youssef", teller: "Youssef Nabil", status: "closed", opening: 80_000, declared: 1_512_000, system: 1_512_000, openedAt: "2026-06-15T06:00:00Z", closedAt: "2026-06-15T22:05:00Z", tillId: "till_2", tillName: "Main till" },
  { id: "shift_zam_0614", branch_id: "br_zamalek", branch_name: "Zamalek", teller_id: "tel_nour", teller: "Nour El-Sayed", status: "force_closed", opening: 120_000, declared: null, system: 1_390_000, openedAt: "2026-06-14T06:00:00Z", closedAt: "2026-06-14T22:40:00Z", tillId: "till_1", tillName: "Front drawer", editedOpen: true, origOpen: 100_000, editReason: "Added float from safe" },
];

const MOCK_SHIFTS = SHIFT_SEEDS.map((s) => ({
  id: s.id, branch_id: s.branch_id, branch_name: s.branch_name, teller_id: s.teller_id, teller_name: s.teller,
  status: s.status, opened_at: s.openedAt, closed_at: s.closedAt, closed_by: s.closedAt ? s.teller_id : null,
  opening_cash: s.opening, opening_cash_original: s.editedOpen ? (s.origOpen ?? null) : null,
  opening_cash_was_edited: !!s.editedOpen, opening_cash_edit_reason: s.editReason ?? null,
  closing_cash_declared: s.declared, closing_cash_system: s.system,
  cash_discrepancy: s.declared != null && s.system != null ? s.declared - s.system : null,
  force_closed_at: s.status === "force_closed" ? s.closedAt : null, force_closed_by: s.status === "force_closed" ? "usr_demo_admin" : null,
  force_close_reason: s.status === "force_closed" ? "Teller left before counting" : null,
  notes: null,
  device_id: s.status === "open" ? "dev_36b" : null, device_code: s.status === "open" ? "36B" : null, device_label: s.status === "open" ? "Counter iPad" : null,
  verification: s.status === "open" ? "server" : "legacy", opened_while_another_open: false, other_till_id: null, flagged_at: null,
  reconciliation_status: null, disagreement_count: 0, open_bills_at_close: null, old_bills_at_close: null,
}));

/** `GET /tills/branches/{id}` as the server answers it: the flagged filter and
 *  `page`/`per_page` when sent (without them, every till on one page). */
export function tillsPage(branchId: string, url?: URL) {
  let data = branchId === ALL_BRANCHES_ID ? MOCK_SHIFTS : MOCK_SHIFTS.filter((s) => s.branch_id === branchId);
  if (url?.searchParams.get("flagged") === "true") {
    data = data.filter((s) => s.opened_while_another_open || s.reconciliation_status === "disagreed");
  }
  const total = data.length;
  const paged = !!url && (url.searchParams.has("page") || url.searchParams.has("per_page"));
  const per_page = paged ? Math.min(200, Math.max(1, Number(url.searchParams.get("per_page")) || 20)) : total || 1;
  const page = paged ? Math.max(1, Number(url.searchParams.get("page")) || 1) : 1;
  return { data: data.slice((page - 1) * per_page, page * per_page), total, page, per_page, total_pages: Math.ceil(total / per_page) };
}

export const MOCK_CURRENT_TILL = {
  has_open_till: true,
  open_elsewhere: [],
  open_bills_notice: { open_bills_count: 0, open_bills_amount: 0, oldest_opened_at: null, old_bills_count: 0, old_bill_hours: 3, seated_tables_count: 0, since: null },
  open_till: MOCK_SHIFTS.find((s) => s.id === "shift_open_zam") ?? null,
  suggested_opening_cash: 100_000,
};

/**
 * TillPersonLine[]: the till's sales by who served them, largest first, adding
 * up to the payment summary (one line for sales nobody was picked or named for).
 */
function byPerson(total: number, summary: { order_count: number }[]) {
  const orders = summary.reduce((s, p) => s + p.order_count, 0);
  const karim = Math.round(total * 0.46);
  const mona = Math.round(total * 0.33);
  const youssef = Math.round(total * 0.19);
  return [
    { person_id: "tel_karim", name: "Karim Saleh", order_count: Math.round(orders * 0.45), total: karim, tips: 0 },
    { person_id: "tel_mona", name: "Mona Adel", order_count: Math.round(orders * 0.34), total: mona, tips: 0 },
    { person_id: "tel_youssef", name: "Youssef Nabil", order_count: Math.round(orders * 0.19), total: youssef, tips: 0 },
    { person_id: null, name: null, order_count: orders - Math.round(orders * 0.45) - Math.round(orders * 0.34) - Math.round(orders * 0.19), total: total - karim - mona - youssef, tips: 0 },
  ];
}

/** ShiftReportResponse keyed by shift id (settlement / payment breakdown). */
function shiftReport(shiftId: string) {
  const shift = MOCK_SHIFTS.find((s) => s.id === shiftId) ?? MOCK_SHIFTS[1];
  const payment_summary = [
    { payment_method: "cash", is_cash: true, order_count: 84, total: 712_000 },
    { payment_method: "card", is_cash: false, order_count: 61, total: 548_000 },
    { payment_method: "talabat_online", is_cash: false, order_count: 28, total: 331_500 },
    { payment_method: "digital_wallet", is_cash: false, order_count: 19, total: 184_000 },
    { payment_method: "talabat_cash", is_cash: true, order_count: 7, total: 69_000 },
  ];
  const total_payments = payment_summary.reduce((s, p) => s + p.total, 0);
  const voided_amount = 18_400;
  // A pay-out says what it was for (and the item a stock purchase names); one
  // from before the type was asked reads "Unspecified".
  const cash_movements = [
    { id: "cm_1", kind: "pay_in", amount: 50_000, created_at: "2026-06-15T12:30:00Z", moved_by_name: "Mona Adel", note: "Float top-up from safe" },
    { id: "cm_2", kind: "pay_out", amount: -30_000, created_at: "2026-06-15T18:15:00Z", moved_by_name: "Karim Saleh", note: "Petty cash — supplier delivery", payout_type: "stock_purchase", payout_item_id: "ing_milk", payout_item_name: "Full-cream milk" },
    { id: "cm_3", kind: "pay_out", amount: -2_000, created_at: "2026-06-15T19:40:00Z", moved_by_name: "Karim Saleh", note: "Ice from the kiosk", payout_type: null },
  ];
  const cash_movements_in = cash_movements.filter((m) => m.amount > 0).reduce((s, m) => s + m.amount, 0);
  const cash_movements_out = -cash_movements.filter((m) => m.amount < 0).reduce((s, m) => s + m.amount, 0);
  return {
    till: shift,
    reconciliation: [
      { method: "cash", payment_method_id: null, is_cash: true, system_total: 781_000, current_system_total: 781_000, order_count: 91, status: "checked", declared_amount: 781_000, note: null, reconciled_by: null, reconciled_at: NOW_ISO, changed_after_close: false },
      { method: "card", payment_method_id: null, is_cash: false, system_total: 548_000, current_system_total: 548_000, order_count: 61, status: "disagreed", declared_amount: 538_000, note: "One slip missing", reconciled_by: null, reconciled_at: NOW_ISO, changed_after_close: false },
    ],
    old_bills_at_close: 1, open_bills_at_close: 2,
    order_number_range: { device_code: "36B", first: 1, last: 199 },
    cash_adjustments: 0, cash_tips: 0, non_cash_tips: 0, safe_drops: 0, total_tips: 0,
    expected_cash: shift.closing_cash_system ?? 1_844_000,
    total_payments,
    net_payments: total_payments - voided_amount,
    voided_amount,
    payment_summary,
    cash_movements,
    cash_movements_in,
    cash_movements_out,
    cash_movements_net: cash_movements_in - cash_movements_out,
    // Only Zamalek asks who is serving; another till's report has no key at all.
    ...(shift.branch_id === "br_zamalek" ? { by_person: byPerson(total_payments, payment_summary) } : {}),
    spot_views: MOCK_TILL_SPOT_VIEWS(shift.id),
    printed_at: NOW_ISO,
  };
}
export const MOCK_TILL_REPORT = shiftReport;

/** TillSpotView[] for a till: one unlocked by a manager and printed; one plain look. */
export function MOCK_TILL_SPOT_VIEWS(tillId: string) {
  const shift = MOCK_SHIFTS.find((s) => s.id === tillId) ?? MOCK_SHIFTS[1];
  const base = { till_id: shift.id, branch_id: shift.branch_id, device_id: null };
  return [
    { ...base, id: `${shift.id}_sv1`, viewed_by: "usr_mona", viewed_by_name: "Mona Adel",
      printed: true, printed_at: "2026-06-15T13:01:00Z",
      approved_by: "usr_demo_admin", approved_by_name: "Shawket Ibrahim", approval_id: "apr_sv1",
      viewed_at: "2026-06-15T13:00:00Z", created_at: "2026-06-15T13:00:00Z" },
    { ...base, id: `${shift.id}_sv2`, viewed_by: "usr_demo_admin", viewed_by_name: "Shawket Ibrahim",
      printed: false, printed_at: null, approved_by: null, approved_by_name: null, approval_id: null,
      viewed_at: "2026-06-15T17:30:00Z", created_at: "2026-06-15T17:30:00Z" },
  ];
}

// ── Permissions ──────────────────────────────────────────────────────────────

/** UserPublic[] for the org (the current admin is filtered out by the page). */
export const MOCK_USERS = [
  { id: "usr_demo_admin", name: "Shawket Ibrahim", email: "shawket@madar.app", phone: "+20 100 000 0000", role: "org_admin", org_id: MOCK_ORG_ID, branch_id: null, is_active: true },
  { id: "usr_mona", name: "Mona Adel", email: "mona@madar.app", phone: "+20 100 111 2222", role: "branch_manager", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", is_active: true },
  { id: "usr_karim", name: "Karim Saleh", email: "karim@madar.app", phone: "+20 100 333 4444", role: "teller", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", is_active: true },
  { id: "usr_youssef", name: "Youssef Nabil", email: "youssef@madar.app", phone: "+20 100 555 6666", role: "teller", org_id: MOCK_ORG_ID, branch_id: "br_newcairo", is_active: true },
  { id: "usr_nour", name: "Nour El-Sayed", email: "nour@madar.app", phone: "+20 100 777 8888", role: "waiter", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", is_active: true },
  { id: "usr_hossam", name: "Hossam Ali", email: "hossam@madar.app", phone: "+20 100 999 0000", role: "kitchen", org_id: MOCK_ORG_ID, branch_id: "br_maadi", is_active: true },
];

const PERM_RESOURCES = [
  "orgs", "branches", "users", "permissions", "settings", "categories", "menu_items",
  "addon_items", "recipes", "inventory", "stocktakes", "suppliers", "purchase_orders",
  "orders", "payments", "shifts",
];
const PERM_ACTIONS = ["read", "create", "update", "delete"];

/**
 * Role defaults: a branch_manager can read everything, write most operational
 * resources, but can't manage orgs/users/permissions. A few cells carry an
 * explicit user override to exercise the override styling.
 */
function roleDefault(resource: string, action: string): boolean {
  if (action === "read") return resource !== "permissions";
  const writableForManager = ["categories", "menu_items", "addon_items", "recipes", "inventory", "stocktakes", "suppliers", "purchase_orders", "orders", "payments", "shifts", "branches", "settings"];
  if (action === "delete") return ["inventory", "stocktakes", "orders", "shifts"].includes(resource);
  return writableForManager.includes(resource);
}

const PERM_OVERRIDES: Record<string, boolean> = {
  "users:read": true, // grant beyond role default
  "purchase_orders:delete": true,
  "payments:update": false, // explicitly deny
};

export function permissionMatrix(_userId: string) {
  const rows: Array<{ resource: string; action: string; role_default: boolean; user_override: boolean | null; effective: boolean }> = [];
  for (const resource of PERM_RESOURCES) {
    for (const action of PERM_ACTIONS) {
      const role_default = roleDefault(resource, action);
      const ovKey = `${resource}:${action}`;
      const user_override = ovKey in PERM_OVERRIDES ? PERM_OVERRIDES[ovKey] : null;
      rows.push({ resource, action, role_default, user_override, effective: user_override ?? role_default });
    }
  }
  return rows;
}

// ── QR codes ────────────────────────────────────────────────────────────────────

/**
 * A small but recognisable QR-looking SVG (deterministic), base64-encoded into a
 * data URL so the <img> renders without a network round-trip. Not a real QR —
 * just a stable placeholder that reads as a scannable code in screenshots.
 */
const QR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 29 29" shape-rendering="crispEdges"><rect width="29" height="29" fill="#fff"/><g fill="#0b1f3a"><path d="M0 0h7v7h-7zM1 1v5h5v-5z M2 2h3v3h-3z"/><path d="M22 0h7v7h-7zM23 1v5h5v-5z M24 2h3v3h-3z"/><path d="M0 22h7v7h-7zM1 23v5h5v-5z M2 24h3v3h-3z"/><rect x="9" y="0" width="1" height="1"/><rect x="11" y="0" width="1" height="1"/><rect x="13" y="1" width="1" height="1"/><rect x="15" y="0" width="1" height="1"/><rect x="18" y="2" width="1" height="1"/><rect x="9" y="2" width="1" height="1"/><rect x="11" y="3" width="1" height="1"/><rect x="13" y="3" width="1" height="1"/><rect x="16" y="4" width="1" height="1"/><rect x="9" y="9" width="1" height="1"/><rect x="11" y="10" width="1" height="1"/><rect x="13" y="9" width="1" height="1"/><rect x="15" y="11" width="1" height="1"/><rect x="17" y="9" width="1" height="1"/><rect x="19" y="12" width="1" height="1"/><rect x="21" y="10" width="1" height="1"/><rect x="23" y="13" width="1" height="1"/><rect x="25" y="9" width="1" height="1"/><rect x="9" y="13" width="1" height="1"/><rect x="11" y="15" width="1" height="1"/><rect x="13" y="17" width="1" height="1"/><rect x="15" y="19" width="1" height="1"/><rect x="10" y="20" width="1" height="1"/><rect x="12" y="22" width="1" height="1"/><rect x="14" y="24" width="1" height="1"/><rect x="16" y="26" width="1" height="1"/><rect x="18" y="20" width="1" height="1"/><rect x="20" y="22" width="1" height="1"/><rect x="22" y="24" width="1" height="1"/><rect x="24" y="26" width="1" height="1"/><rect x="26" y="20" width="1" height="1"/><rect x="20" y="15" width="1" height="1"/><rect x="22" y="17" width="1" height="1"/><rect x="24" y="14" width="1" height="1"/><rect x="26" y="16" width="1" height="1"/><rect x="18" y="9" width="1" height="1"/><rect x="9" y="17" width="1" height="1"/><rect x="9" y="25" width="1" height="1"/><rect x="11" y="27" width="1" height="1"/><rect x="13" y="13" width="1" height="1"/><rect x="15" y="15" width="1" height="1"/></g></svg>`;

function qrResponse(kind: string, slug: string, code: string) {
  const base64 = typeof btoa === "function" ? btoa(QR_SVG) : Buffer.from(QR_SVG).toString("base64");
  return {
    kind,
    short_code: code,
    short_url: `https://mdr.to/${code}`,
    long_url: `https://order.madar.app/${slug}`,
    qr_data_url: `data:image/svg+xml;base64,${base64}`,
  };
}
export const MOCK_QR = qrResponse;

// ── Delivery settings (branch-scoped) ─────────────────────────────────────────

export const MOCK_DELIVERY_SETTINGS = {
  branch_id: "br_zamalek",
  in_mall_enabled: true,
  in_mall_open_time: "10:00:00",
  in_mall_close_time: "23:30:00",
  in_mall_fee: 1_500,
  in_mall_discount_id: null,
  in_mall_override: "default",
  in_mall_require_location: true,
  outside_enabled: true,
  outside_open_time: "09:00:00",
  outside_close_time: "23:00:00",
  outside_discount_id: null,
  outside_override: "default",
  umbrella_enabled: false,
  umbrella_open_time: null,
  umbrella_close_time: null,
  umbrella_fee: 2_000,
  umbrella_discount_id: null,
  umbrella_override: "default",
  pickup_enabled: true,
  pickup_open_time: null,
  pickup_close_time: null,
  pickup_fee: 0,
  pickup_discount_id: null,
  pickup_override: "default",
  prep_time_minutes: 20,
  max_road_distance_meters: 5_000,
  otp_required: true,
};

// ── Insights: menu margin ledger, margin watch, targets, decisions ────────────

interface InsightSignal { kind: string; params: Record<string, unknown>; link: string }
interface LedgerSeed {
  id: string; name: string; size: string; qty: number; prevQty: number;
  /** Unit price / unit cost in piastres; null cost = recipe incomplete. */
  price: number; unitCost: number | null;
  onMenu?: boolean; flags?: InsightSignal[];
}

/** Plausible coffee-shop economics against the 60% default target. */
const LEDGER_SEEDS: LedgerSeed[] = [
  { id: "mi_latte", name: "Latte", size: "M", qty: 102, prevQty: 96, price: 5_500, unitCost: 1_520 },
  { id: "mi_latte", name: "Latte", size: "L", qty: 64, prevQty: 58, price: 6_500, unitCost: 1_760 },
  { id: "mi_cheesecake", name: "Cheesecake", size: "one_size", qty: 93, prevQty: 88, price: 9_000, unitCost: 3_400 },
  { id: "mi_cappuccino", name: "Cappuccino", size: "one_size", qty: 116, prevQty: 121, price: 6_000, unitCost: 1_740 },
  { id: "mi_frappuccino", name: "Frappuccino", size: "one_size", qty: 76, prevQty: 69, price: 8_500, unitCost: 2_900 },
  { id: "mi_americano", name: "Americano", size: "one_size", qty: 96, prevQty: 104, price: 5_000, unitCost: 950 },
  {
    id: "mi_icedlatte", name: "Iced Latte", size: "one_size", qty: 70, prevQty: 61, price: 7_000, unitCost: 3_200,
    flags: [
      { kind: "below_target", params: { margin_pct: 54.3, target_pct: 60 }, link: "pricing" },
      { kind: "price_candidate", params: { margin_pct: 54.3, target_pct: 60, suggested_price: 7_600, elasticity: -1.35, expected_margin_per_day_delta: 5_200, last_worked: true }, link: "pricing" },
    ],
  },
  {
    id: "mi_coldbrew", name: "Cold Brew", size: "one_size", qty: 43, prevQty: 38, price: 6_500, unitCost: 1_300,
    flags: [{ kind: "cost_spike", params: { ingredient: "Espresso Beans", pct: 12.5 }, link: "studio_recipe" }],
  },
  {
    id: "mi_croissant", name: "Croissant", size: "one_size", qty: 50, prevQty: 57, price: 4_500, unitCost: 4_650,
    flags: [{ kind: "below_cost", params: { margin: -7_500, revenue: 225_000, cost: 232_500 }, link: "pricing" }],
  },
  {
    id: "mi_matcha", name: "Matcha Latte", size: "one_size", qty: 40, prevQty: 44, price: 8_000, unitCost: null,
    flags: [{ kind: "recipe_incomplete", params: {}, link: "studio_recipe" }],
  },
  {
    id: "mi_flatwhite", name: "Flat White", size: "one_size", qty: 0, prevQty: 12, price: 6_000, unitCost: 1_650,
    flags: [{ kind: "removal_candidate", params: {}, link: "studio" }],
  },
];

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Signals suppressed by a demo dismiss/snooze/fix (server-side in real life). */
const suppressedSignals = new Set<string>();
const signalKey = (item: string, size: string, kind: string) => `${item}|${size}|${kind}`;

let mockOrgTargetPct: number | null = null;
const mockBranchTargets = new Map<string, number>();
const effectiveTargetPct = () => mockOrgTargetPct ?? 60;

export const mockMarginTargets = () => ({
  org_default_pct: mockOrgTargetPct,
  builtin_default_pct: 60,
  branches: Array.from(mockBranchTargets, ([branch_id, target_pct]) => ({ branch_id, target_pct })),
});

export const mockPutMarginTarget = (b: { branch_id?: string | null; target_pct: number }) => {
  if (b.branch_id) mockBranchTargets.set(b.branch_id, b.target_pct);
  else mockOrgTargetPct = b.target_pct;
  return mockMarginTargets();
};

const buildLedgerRows = () => {
  const rows = LEDGER_SEEDS.map((s) => {
    const revenue = s.qty * s.price;
    const cost = s.unitCost == null || s.qty === 0 ? null : s.qty * s.unitCost;
    const margin = cost == null ? null : revenue - cost;
    const prevMargin = s.unitCost == null || s.prevQty === 0 ? null : s.prevQty * (s.price - s.unitCost);
    return {
      menu_item_id: s.id,
      size_label: s.size,
      item_name: s.name,
      category_id: null,
      category_name: null,
      on_menu: s.onMenu ?? true,
      quantity_sold: s.qty,
      revenue,
      cost,
      margin,
      margin_pct: margin != null && revenue > 0 ? round1((margin / revenue) * 100) : null,
      margin_share_pct: null as number | null,
      class: null as string | null,
      popularity_pct: null as number | null,
      prev_quantity: s.prevQty,
      prev_margin: prevMargin,
      flags: (s.flags ?? []).filter((f) => !suppressedSignals.has(signalKey(s.id, s.size, f.kind))),
    };
  });
  const marginKnown = rows.reduce((sum, r) => sum + (r.margin ?? 0), 0);
  if (marginKnown > 0) {
    for (const r of rows) {
      if (r.margin != null) r.margin_share_pct = round1((r.margin / marginKnown) * 100);
    }
  }
  // Classic menu-engineering class over classified rows (mirrors the server).
  const classified = rows.filter((r) => r.margin != null && r.quantity_sold > 0);
  if (classified.length > 0) {
    const totalUnits = classified.reduce((s2, r) => s2 + r.quantity_sold, 0);
    const popThreshold = 0.7 / classified.length;
    const units = classified.reduce((s2, r) => s2 + r.quantity_sold, 0);
    const profit = classified.reduce((s2, r) => s2 + (r.margin ?? 0), 0);
    const avgUnitProfit = units > 0 ? profit / units : 0;
    for (const r of classified) {
      const pop = r.quantity_sold / Math.max(totalUnits, 1);
      const unitProfit = (r.margin ?? 0) / r.quantity_sold;
      r.popularity_pct = round1(pop * 100);
      r.class =
        pop >= popThreshold
          ? unitProfit >= avgUnitProfit ? "star" : "workhorse"
          : unitProfit >= avgUnitProfit ? "challenge" : "dog";
    }
  }
  // Server pre-ranks: best margin first, unknown-cost rows last.
  rows.sort((a, b) => (b.margin ?? Number.MIN_SAFE_INTEGER) - (a.margin ?? Number.MIN_SAFE_INTEGER));
  return rows;
};

const buildLedgerTotals = (rows: ReturnType<typeof buildLedgerRows>) => {
  const target = effectiveTargetPct();
  const revenue = rows.reduce((s, r) => s + r.revenue, 0);
  const costKnown = rows.reduce((s, r) => s + (r.cost ?? 0), 0);
  const marginKnown = rows.reduce((s, r) => s + (r.margin ?? 0), 0);
  const revenueKnown = rows.filter((r) => r.cost != null).reduce((s, r) => s + r.revenue, 0);
  return {
    revenue,
    cost_known: costKnown,
    margin_known: marginKnown,
    margin_pct: revenueKnown > 0 ? round1((marginKnown / revenueKnown) * 100) : null,
    revenue_cost_unknown: rows.filter((r) => r.cost == null && r.quantity_sold > 0).reduce((s, r) => s + r.revenue, 0),
    prev_revenue: LEDGER_SEEDS.reduce((s, x) => s + x.prevQty * x.price, 0),
    prev_margin_known: rows.reduce((s, r) => s + (r.prev_margin ?? 0), 0),
    below_target_gap: rows.reduce(
      (s, r) =>
        r.margin != null && r.margin_pct != null && r.margin_pct < target
          ? s + Math.round((target / 100) * r.revenue - r.margin)
          : s,
      0,
    ),
  };
};

/** GET /insights/branches/{id}/menu-margin */
export const mockMenuMargin = () => {
  const rows = buildLedgerRows();
  return {
    branch_id: ALL_BRANCHES_ID,
    from: null,
    to: null,
    cost_basis: "snapshot",
    target_pct: effectiveTargetPct(),
    target_source: mockOrgTargetPct != null ? "org" : "default",
    rows,
    rows_cost_unknown: rows.filter((r) => r.cost == null && r.quantity_sold > 0).length,
    totals: buildLedgerTotals(rows),
  };
};

/** GET /insights/branches/{id}/margin-watch */
export const mockMarginWatch = () => {
  const rows = buildLedgerRows();
  const known = rows.filter((r) => r.margin != null);
  return {
    branch_id: ALL_BRANCHES_ID,
    from: null,
    to: null,
    target_pct: effectiveTargetPct(),
    top: known.slice(0, 3),
    bottom: [...known].sort((a, b) => (a.margin ?? 0) - (b.margin ?? 0)).slice(0, 3),
    open_signals: rows.reduce((s, r) => s + r.flags.length, 0),
    rows_cost_unknown: rows.filter((r) => r.cost == null && r.quantity_sold > 0).length,
    totals: buildLedgerTotals(rows),
  };
};

const skuWindow = (qty: number, price: number, unitCost: number | null) => {
  const revenue = qty * price;
  const cost = unitCost == null ? null : qty * unitCost;
  const margin = cost == null ? null : revenue - cost;
  return {
    window_days: 28,
    quantity: qty,
    revenue,
    cost,
    margin,
    margin_pct: margin != null && revenue > 0 ? round1((margin / revenue) * 100) : null,
    qty_per_day: round2(qty / 28),
  };
};

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

/** Newest first — one fully measured, one still measuring. */
export const mockDecisions: Record<string, unknown>[] = [
  {
    id: "dec_iced_price",
    branch_id: null,
    menu_item_id: "mi_icedlatte",
    size_label: "one_size",
    item_name: "Iced Latte",
    signal_kind: "price_candidate",
    action: "acted",
    detail: {},
    baseline: skuWindow(58, 6_500, 3_200),
    created_by: "u_admin",
    created_at: daysAgo(3),
    impact: skuWindow(8, 7_000, 3_200),
    impact_complete: false,
  },
  {
    id: "dec_croissant_cost",
    branch_id: null,
    menu_item_id: "mi_croissant",
    size_label: "one_size",
    item_name: "Croissant",
    signal_kind: "below_cost",
    action: "dismissed",
    detail: {},
    baseline: skuWindow(61, 4_500, 4_650),
    created_by: "u_admin",
    created_at: daysAgo(30),
    impact: skuWindow(55, 4_500, 4_650),
    impact_complete: true,
  },
];

/** POST /insights/decisions — suppress the signal + append to the log. */
export const mockCreateDecision = (b: Record<string, unknown>) => {
  const item = String(b.menu_item_id ?? "");
  const size = String(b.size_label ?? "one_size");
  const kind = String(b.signal_kind ?? "");
  suppressedSignals.add(signalKey(item, size, kind));
  const seed = LEDGER_SEEDS.find((s) => s.id === item && s.size === size) ?? LEDGER_SEEDS[0];
  const decision: Record<string, unknown> = {
    id: `dec_${Math.random().toString(36).slice(2, 10)}`,
    branch_id: b.branch_id ?? null,
    menu_item_id: item,
    size_label: size,
    item_name: seed.name,
    signal_kind: kind,
    action: b.action ?? "dismissed",
    detail: b.detail ?? {},
    baseline: skuWindow(seed.qty, seed.price, seed.unitCost),
    created_by: "u_admin",
    created_at: new Date().toISOString(),
    impact: null,
    impact_complete: false,
  };
  mockDecisions.unshift(decision);
  return decision;
};
// ── Floor plan ──────────────────────────────────────────────────────────────
// A mutable in-memory room, so the floor editor's direct manipulation (drag,
// nudge, save, status walk) is exercisable in mock mode. Seeded with a real
// arrangement rather than a grid, including a table left `dirty` by a
// checkout — the state the POS's bussing flow hands over.

interface MockFloorSection {
  id: string;
  org_id: string;
  branch_id: string;
  name: string;
  ordering: number;
  canvas_w: number;
  canvas_h: number;
  created_at: string;
  updated_at: string;
}

interface MockFloorTable {
  id: string;
  org_id: string;
  branch_id: string;
  section_id: string | null;
  label: string;
  seats: number;
  shape: string;
  pos_x: number;
  pos_y: number;
  width: number;
  height: number;
  rotation: number;
  status: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const FLOOR_STAMP = "2026-08-01T09:00:00Z";
let floorSeq = 0;
const nextFloorId = (prefix: string) => `${prefix}_${++floorSeq}`;

const mockSections: MockFloorSection[] = [
  { id: "sec_indoor", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", name: "Indoor", ordering: 0, canvas_w: 1000, canvas_h: 700, created_at: FLOOR_STAMP, updated_at: FLOOR_STAMP },
  { id: "sec_terrace", org_id: MOCK_ORG_ID, branch_id: "br_zamalek", name: "Terrace", ordering: 1, canvas_w: 1000, canvas_h: 700, created_at: FLOOR_STAMP, updated_at: FLOOR_STAMP },
];

const table = (
  id: string,
  section_id: string | null,
  label: string,
  seats: number,
  shape: string,
  pos_x: number,
  pos_y: number,
  width: number,
  height: number,
  status: string,
  rotation = 0,
): MockFloorTable => ({
  id, org_id: MOCK_ORG_ID, branch_id: "br_zamalek", section_id, label, seats, shape,
  pos_x, pos_y, width, height, rotation, status, is_active: true,
  created_at: FLOOR_STAMP, updated_at: FLOOR_STAMP,
});

const mockTables: MockFloorTable[] = [
  table("tbl_1", "sec_indoor", "T1", 2, "circle", 100, 90, 90, 90, "seated"),
  table("tbl_2", "sec_indoor", "T2", 4, "rect", 280, 80, 140, 100, "free"),
  table("tbl_3", "sec_indoor", "T3", 4, "rect", 500, 80, 140, 100, "dirty"),
  table("tbl_4", "sec_indoor", "T4", 6, "rect", 730, 70, 160, 120, "held"),
  table("tbl_5", "sec_indoor", "T5", 2, "circle", 120, 300, 90, 90, "free"),
  table("tbl_6", "sec_indoor", "T6", 8, "rect", 300, 290, 260, 120, "seated", 15),
  table("tbl_7", "sec_indoor", "T7", 2, "circle", 690, 310, 90, 90, "dirty"),
  table("tbl_8", "sec_indoor", "Bar 1", 1, "rect", 120, 520, 60, 60, "free"),
  table("tbl_9", "sec_indoor", "Bar 2", 1, "rect", 200, 520, 60, 60, "seated"),
  table("tbl_10", "sec_terrace", "P1", 4, "rect", 120, 120, 140, 100, "free"),
  table("tbl_11", "sec_terrace", "P2", 4, "rect", 340, 120, 140, 100, "seated"),
  table("tbl_12", "sec_terrace", "P3", 2, "circle", 560, 130, 90, 90, "free"),
  // A QR-era row that belongs to no section — the "Unassigned" tab.
  table("tbl_13", null, "QR-1", 2, "rect", 0, 0, 80, 80, "free"),
];

export const floorSections = (branchId: string) =>
  mockSections.filter((s) => s.branch_id === branchId || branchId === ALL_BRANCHES_MOCK);

export const floorTables = (branchId: string) =>
  mockTables.filter((t) => t.branch_id === branchId || branchId === ALL_BRANCHES_MOCK);

/** Mock-only sentinel so an unscoped read still shows the seeded room. */
const ALL_BRANCHES_MOCK = "__all__";

export const addFloorSection = (branchId: string, name: string) => {
  const row: MockFloorSection = {
    id: nextFloorId("sec"), org_id: MOCK_ORG_ID, branch_id: branchId, name,
    ordering: mockSections.length, canvas_w: 1000, canvas_h: 700,
    created_at: FLOOR_STAMP, updated_at: FLOOR_STAMP,
  };
  mockSections.push(row);
  return row;
};

export const patchFloorSection = (id: string, patch: Record<string, unknown>) => {
  const row = mockSections.find((s) => s.id === id);
  if (!row) return null;
  Object.assign(row, patch);
  return row;
};

export const deleteFloorSection = (id: string) => {
  const i = mockSections.findIndex((s) => s.id === id);
  if (i >= 0) mockSections.splice(i, 1);
  // Mirrors the server's ON DELETE SET NULL: tables survive, unassigned.
  for (const t of mockTables) if (t.section_id === id) t.section_id = null;
};

export const addFloorTable = (body: Record<string, unknown>) => {
  const row = table(
    nextFloorId("tbl"),
    (body.section_id as string | null) ?? null,
    (body.label as string) ?? "New",
    (body.seats as number) ?? 2,
    (body.shape as string) ?? "rect",
    (body.pos_x as number) ?? 40,
    (body.pos_y as number) ?? 40,
    (body.width as number) ?? 80,
    (body.height as number) ?? 80,
    "free",
  );
  row.branch_id = (body.branch_id as string) ?? "br_zamalek";
  mockTables.push(row);
  return row;
};

export const patchFloorTable = (id: string, patch: Record<string, unknown>) => {
  const row = mockTables.find((t) => t.id === id);
  if (!row) return null;
  for (const [k, v] of Object.entries(patch)) {
    if (v !== null && v !== undefined) (row as unknown as Record<string, unknown>)[k] = v;
  }
  return row;
};

export const deleteFloorTable = (id: string) => {
  const i = mockTables.findIndex((t) => t.id === id);
  if (i >= 0) mockTables.splice(i, 1);
};

export const saveFloorLayout = (branchId: string, tables: Record<string, unknown>[]) => {
  for (const patch of tables) patchFloorTable(patch.id as string, patch);
  return floorTables(branchId);
};

// ── Bookings ──────────────────────────────────────────────────────────────

const mockBookingSettings: Record<string, Record<string, unknown>> = {};

export const bookingSettings = (branchId: string) =>
  mockBookingSettings[branchId] ?? {
    branch_id: branchId,
    enabled: true,
    hours: [0, 1, 2, 3, 4, 5, 6].map((dow) => ({ dow, open: "12:00", close: "23:00" })),
    slot_minutes: 30,
    default_duration_minutes: 90,
    min_party: 1,
    max_party: 12,
    lead_time_minutes: 60,
    horizon_days: 30,
    hold_minutes: 15,
    auto_no_show_minutes: 30,
    reminder_lead_minutes: 120,
    require_otp: true,
    max_covers_per_slot: null,
    blackout_dates: [],
  };

export const putBookingSettings = (body: Record<string, unknown>) => {
  const branchId = String(body.branch_id);
  mockBookingSettings[branchId] = { ...bookingSettings(branchId), ...body };
  return mockBookingSettings[branchId];
};

interface MockBooking {
  id: string;
  branch_id: string;
  status: string;
  party_size: number;
  starts_at: string;
  ends_at: string;
  held_from: string;
  guest_name: string;
  guest_phone: string;
  phone_verified: boolean;
  notes: string | null;
  source: string;
  locale: string;
  section_id: string | null;
  open_ticket_id: string | null;
  table_ids: string[];
  table_labels: string[];
  needs_table: boolean;
  created_by: string | null;
  cancel_reason: string | null;
  cancelled_by: string | null;
  seated_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  no_show_at: string | null;
  reminder_sent_at: string | null;
  created_at: string;
  updated_at: string;
}

const todayAt = (h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const isoOf = (d: Date) => d.toISOString();
const plusMin = (d: Date, n: number) => new Date(d.getTime() + n * 60_000);

let bookingSeq = 0;
const mkBooking = (over: Partial<MockBooking>): MockBooking => {
  const start = todayAt(19, 0);
  const t0 = mockTables[0];
  return {
    id: `bk-${++bookingSeq}`,
    branch_id: t0?.branch_id ?? "b1",
    status: "confirmed",
    party_size: 2,
    starts_at: isoOf(start),
    ends_at: isoOf(plusMin(start, 90)),
    held_from: isoOf(plusMin(start, -15)),
    guest_name: "Guest",
    guest_phone: "201000000000",
    phone_verified: true,
    notes: null,
    source: "public",
    locale: "en",
    section_id: null,
    open_ticket_id: null,
    table_ids: t0 ? [t0.id] : [],
    table_labels: t0 ? [t0.label] : [],
    needs_table: !t0,
    created_by: null,
    cancel_reason: null,
    cancelled_by: null,
    seated_at: null,
    completed_at: null,
    cancelled_at: null,
    no_show_at: null,
    reminder_sent_at: null,
    created_at: FLOOR_STAMP,
    updated_at: FLOOR_STAMP,
    ...over,
  };
};

const mockBookings: MockBooking[] = [
  mkBooking({ guest_name: "Ahmed Samir", party_size: 4 }),
  mkBooking({ guest_name: "Nour El-Din", party_size: 2, starts_at: isoOf(todayAt(20, 30)), ends_at: isoOf(todayAt(22, 0)), held_from: isoOf(todayAt(20, 15)), source: "host", table_ids: [], table_labels: [], needs_table: true }),
  mkBooking({ guest_name: "Mariam H.", party_size: 6, status: "seated", starts_at: isoOf(todayAt(13, 0)), ends_at: isoOf(todayAt(14, 30)), held_from: isoOf(todayAt(12, 45)), seated_at: isoOf(todayAt(13, 5)) }),
];

export const listBookings = (branchId: string, _date: string | null) =>
  mockBookings.filter((b) => b.branch_id === branchId || branchId === ALL_BRANCHES_MOCK);

export const getBooking = (id: string) => mockBookings.find((b) => b.id === id) ?? null;

export const addBooking = (body: Record<string, unknown>) => {
  const start = new Date(String(body.starts_at));
  const ids = (body.table_ids as string[] | null | undefined) ?? (mockTables[0] ? [mockTables[0].id] : []);
  const row = mkBooking({
    branch_id: String(body.branch_id),
    party_size: Number(body.party_size),
    starts_at: isoOf(start),
    ends_at: isoOf(plusMin(start, Number(body.duration_minutes ?? 90))),
    held_from: isoOf(plusMin(start, -15)),
    guest_name: String(body.guest_name),
    guest_phone: String(body.guest_phone),
    notes: (body.notes as string | null) ?? null,
    source: "host",
    table_ids: ids,
    table_labels: ids.map((id) => mockTables.find((t) => t.id === id)?.label ?? "?"),
    needs_table: ids.length === 0,
  });
  mockBookings.push(row);
  return row;
};

export const patchBooking = (id: string, body: Record<string, unknown>) => {
  const b = getBooking(id);
  if (!b) return null;
  Object.assign(b, body, { updated_at: new Date().toISOString() });
  if (Array.isArray(body.table_ids)) {
    b.table_labels = (body.table_ids as string[]).map((tid) => mockTables.find((t) => t.id === tid)?.label ?? "?");
    b.needs_table = b.table_ids.length === 0;
  }
  return b;
};

export const setBookingStatus = (id: string, status: string) => {
  const b = getBooking(id);
  if (!b) return null;
  b.status = status;
  b.needs_table = false;
  return b;
};

export const bookingAvailability = (_branchId: string, date: string, party: number) => {
  const [y, m, d] = date.split("-").map(Number);
  const slots = [];
  for (let h = 12; h < 22; h += 1) {
    for (const mm of [0, 30]) {
      const s = new Date(y, (m || 1) - 1, d || 1, h, mm, 0, 0);
      const available = party <= 6 && !(h === 19 && mm === 0);
      slots.push({ starts_at: isoOf(s), ends_at: isoOf(plusMin(s, 90)), available, table_ids: available && mockTables[0] ? [mockTables[0].id] : [] });
    }
  }
  return { date, timezone: "Africa/Cairo", slots };
};

export const bookingStats = () => ({ total: 3, covers: 6, seated: 1, completed: 0, no_show: 0, cancelled: 0, public_count: 2, host_count: 1, no_show_rate: 0 });

/**
 * Till sessions for the Tills report — one closed short, one over, one
 * force-closed with nobody's count, one still open. Every closed row adds up:
 * opening + net cash + pay-ins − pay-outs − drops + adjustments = expected.
 */
export const MOCK_TILL_SESSIONS: TillSessionRow[] = [
  {
    till_id: "till_1", business_date: "2026-09-18", branch_id: "branch_zam", branch_name: "Zamalek", branch_code: "ZAM",
    teller_id: "user_nour", teller_name: "Nour Adel", opened_at: "2026-09-18T06:05:00Z", status: "closed",
    opening_cash: 50000, net_cash_payment: 412300, pay_ins: 20000, pay_outs: 7500,
    cash_drops: 300000, cash_adjustments: 0, closing_cash_declared: 173300, closing_cash_system: 174800,
    cash_discrepancy: -1500, orders_count: 148, net_sales: 486200, closed_at: "2026-09-18T17:40:00Z",
  },
  {
    till_id: "till_2", business_date: "2026-09-18", branch_id: "branch_mad", branch_name: "Maadi", branch_code: "MAD",
    teller_id: "user_omar", teller_name: "Omar Fathy", opened_at: "2026-09-18T06:10:00Z", status: "closed",
    opening_cash: 50000, net_cash_payment: 268900, pay_ins: 0, pay_outs: 12000,
    cash_drops: 200000, cash_adjustments: -500, closing_cash_declared: 107150, closing_cash_system: 106400,
    cash_discrepancy: 750, orders_count: 96, net_sales: 312400, closed_at: "2026-09-18T18:02:00Z",
  },
  {
    // Opened late, force-closed by a manager after midnight: no declared count, so no variance.
    till_id: "till_4", business_date: "2026-09-18", branch_id: "branch_mad", branch_name: "Maadi", branch_code: "MAD",
    teller_id: "user_sara", teller_name: "Sara Helmy", opened_at: "2026-09-18T15:30:00Z", status: "force_closed",
    opening_cash: 30000, net_cash_payment: 143200, pay_ins: 0, pay_outs: 0,
    cash_drops: 100000, cash_adjustments: 0, closing_cash_declared: null, closing_cash_system: 73200,
    cash_discrepancy: null, orders_count: 52, net_sales: 171900, closed_at: "2026-09-18T22:20:00Z",
  },
  {
    till_id: "till_3", business_date: "2026-09-19", branch_id: "branch_zam", branch_name: "Zamalek", branch_code: "ZAM",
    teller_id: "user_nour", teller_name: "Nour Adel", opened_at: "2026-09-19T06:00:00Z", status: "open",
    opening_cash: 50000, net_cash_payment: 98400, pay_ins: 0, pay_outs: 0,
    cash_drops: 0, cash_adjustments: 0, closing_cash_declared: null, closing_cash_system: null,
    cash_discrepancy: null, orders_count: 37, net_sales: 104800, closed_at: null,
  },
];

/**
 * Reports › Pay-outs over the till sessions above (MOCK_TILL_SESSIONS): the
 * same tills, so the pay-outs here add up to that report's Pay-outs column
 * (Zamalek's 75.00, Maadi's 120.00) and "left in the drawers" to its expected
 * closes less the opening floats. One pay-out was reversed by a correction:
 * listed, marked, and in no total.
 */
export const MOCK_PAYOUT_ROWS: PayoutRow[] = [
  {
    id: "po_1", till_id: "till_2", business_date: "2026-09-18", created_at: "2026-09-18T14:20:00Z", branch_id: "branch_mad", branch_name: "Maadi", branch_code: "MAD",
    teller_id: "user_omar", teller_name: "Omar Fathy", amount: 8000, payout_type: "stock_purchase", payout_item_id: "ing_milk", payout_item_name: "Full-cream milk",
    note: "Milk, 10 L from the corner shop", corrected: false, expense_advance: false,
  },
  {
    id: "po_2", till_id: "till_2", business_date: "2026-09-18", created_at: "2026-09-18T11:05:00Z", branch_id: "branch_mad", branch_name: "Maadi", branch_code: "MAD",
    teller_id: "user_omar", teller_name: "Omar Fathy", amount: 4000, payout_type: "expense", payout_item_id: null, payout_item_name: null,
    note: "Cleaning supplies", corrected: false, expense_advance: false,
  },
  {
    id: "po_3", till_id: "till_1", business_date: "2026-09-18", created_at: "2026-09-18T10:40:00Z", branch_id: "branch_zam", branch_name: "Zamalek", branch_code: "ZAM",
    teller_id: "user_nour", teller_name: "Nour Adel", amount: 3000, payout_type: "owner_withdrawal", payout_item_id: null, payout_item_name: null,
    note: "Owner, by mistake", corrected: true, expense_advance: false,
  },
  {
    id: "po_4", till_id: "till_1", business_date: "2026-09-18", created_at: "2026-09-18T09:15:00Z", branch_id: "branch_zam", branch_name: "Zamalek", branch_code: "ZAM",
    teller_id: "user_nour", teller_name: "Nour Adel", amount: 2500, payout_type: "stock_purchase", payout_item_id: null, payout_item_name: null,
    note: "Hassan: vegetables from the market", corrected: false, expense_advance: true,
  },
  {
    id: "po_5", till_id: "till_1", business_date: "2026-09-18", created_at: "2026-09-18T08:30:00Z", branch_id: "branch_zam", branch_name: "Zamalek", branch_code: "ZAM",
    teller_id: "user_nour", teller_name: "Nour Adel", amount: 5000, payout_type: null, payout_item_id: null, payout_item_name: null,
    note: "Supplier delivery", corrected: false, expense_advance: false,
  },
];

/** PayoutsReport for MOCK_PAYOUT_ROWS, its trend at `granularity` (2026-09-18 is a Friday: its week starts on the 12th). */
export function MOCK_PAYOUTS_REPORT(granularity: string = "day"): PayoutsReport {
  const period = granularity === "week" ? "2026-09-12" : granularity === "month" ? "2026-09-01" : "2026-09-18";
  return {
    granularity: granularity === "week" || granularity === "month" ? granularity : "day",
    payout_rows: MOCK_PAYOUT_ROWS.length,
    previous_from: "2026-08-17T21:00:00Z",
    previous_to: "2026-09-17T21:00:00Z",
    totals: [
      { payout_type: "stock_purchase", amount: 10500, count: 2 },
      { payout_type: null, amount: 5000, count: 1 },
      { payout_type: "expense", amount: 4000, count: 1 },
      // Its one pay-out was corrected: nothing left of it.
      { payout_type: "owner_withdrawal", amount: 0, count: 0 },
    ],
    previous_totals: [
      { payout_type: "bank_deposit", amount: 20000, count: 1 },
      { payout_type: null, amount: 9000, count: 3 },
      { payout_type: "stock_purchase", amount: 7000, count: 1 },
      { payout_type: "expense", amount: 5000, count: 2 },
    ],
    trend: [
      { period_start: period, payout_type: "expense", amount: 4000, count: 1 },
      { period_start: period, payout_type: "owner_withdrawal", amount: 0, count: 0 },
      { period_start: period, payout_type: "stock_purchase", amount: 10500, count: 2 },
      { period_start: period, payout_type: null, amount: 5000, count: 1 },
    ],
    by_branch: [
      { branch_id: "branch_mad", branch_name: "Maadi", payout_type: "stock_purchase", amount: 8000, count: 1 },
      { branch_id: "branch_mad", branch_name: "Maadi", payout_type: "expense", amount: 4000, count: 1 },
      { branch_id: "branch_zam", branch_name: "Zamalek", payout_type: null, amount: 5000, count: 1 },
      { branch_id: "branch_zam", branch_name: "Zamalek", payout_type: "stock_purchase", amount: 2500, count: 1 },
      { branch_id: "branch_zam", branch_name: "Zamalek", payout_type: "owner_withdrawal", amount: 0, count: 0 },
    ],
    by_teller: [
      { teller_id: "user_nour", teller_name: "Nour Adel", payout_type: null, amount: 5000, count: 1 },
      { teller_id: "user_nour", teller_name: "Nour Adel", payout_type: "stock_purchase", amount: 2500, count: 1 },
      { teller_id: "user_nour", teller_name: "Nour Adel", payout_type: "owner_withdrawal", amount: 0, count: 0 },
      { teller_id: "user_omar", teller_name: "Omar Fathy", payout_type: "stock_purchase", amount: 8000, count: 1 },
      { teller_id: "user_omar", teller_name: "Omar Fathy", payout_type: "expense", amount: 4000, count: 1 },
    ],
    stock_items: [
      { item_id: "ing_milk", item_name: "Full-cream milk", amount: 8000, count: 1 },
      { item_id: null, item_name: null, amount: 2500, count: 1 },
    ],
    cash_flow: {
      tills: 4,
      net_cash_payment: 922_800,
      pay_ins: 20_000,
      pay_outs: 19_500,
      safe_drops: 600_000,
      cash_adjustments: -500,
      left_in_drawers: 922_800 + 20_000 - 19_500 - 600_000 - 500,
    },
  };
}
