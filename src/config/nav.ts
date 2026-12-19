import type { LucideIcon } from "lucide-react";
import {
  ClipboardCheck,
  BellRing,
  CalendarHeart,
  CreditCard,
  Gauge,
  Gift,
  HandCoins,
  Armchair,
  Network,
  Contact,
  ArrowLeftRight,
  Wallet,
  BadgePercent,
  Boxes,
  Building2,
  CalendarClock,
  CalendarRange,
  ClipboardList,
  Combine,
  Factory,
  Tablet,
  Coins,
  CupSoda,
  FileBarChart,
  Home,
  Inbox,
  Layers,
  LayoutDashboard,
  Package,
  Receipt,
  Sandwich,
  Scale,
  Landmark,
  BookOpen,
  BookText,
  ListTree,
  Settings,
  Settings2,
  SlidersHorizontal,
  Star,
  ShoppingCart,
  Shapes,
  TicketPercent,
  // MessagesSquare, // unused while AI analytics is disabled (see below)
  Store,
  Trash2,
  Telescope,
  TrendingUp,
  ListChecks,
  UserRound,
  Users,
  UtensilsCrossed,
  Timer,
} from "lucide-react";
import type { Authz } from "@/data/authz/use-authz";
import { Cap, type Capability } from "@/generated/capabilities";
import { type Feature } from "@/generated/plans";
import { orgHasFeature } from "@/lib/plan-features";
import { env } from "@/data/config/env";

export interface NavLeaf {
  to: string;
  labelKey: string;
  fallback: string;
  icon: LucideIcon;
  /** Platform (super admin) only. */
  superAdminOnly?: boolean;
  /** Visible when the person holds ANY of these capabilities (sidebar +
   *  command palette). Omitted = visible to everyone signed in. Never a role. */
  caps?: Capability[];
  /** The org module this page belongs to (PS-2). Omitted = every org. */
  module?: OrgModule;
  /**
   * The plan feature this page belongs to (madar-plan, `generated/plans.ts`).
   * Omitted = every plan. A Free org does not see the page, and its URL shows
   * the upgrade page. Independent of `caps`: the server already trims a Free
   * org's capabilities, but a page gated only on a module needs this.
   */
  feature?: Feature;
  /** The set-up checklist (SA-4): shown, to whoever holds `caps`, only while it is incomplete. */
  setup?: boolean;
  /** Another site (Rewards by Madar's host): the row opens it in a new tab; `to` still tags the paths. */
  href?: string;
}

/**
 * `pos` = selling, catalog, stock and their reports; `dawam` = attendance, roster, payroll;
 * `factory` = the factory back office (production orders, bills of materials; Release D S1);
 * `payables` = suppliers and payables (supplier bills, payments, statements; Release D S8);
 * `accounting` = the double-entry ledger (journal, general ledger, statements; Release D3 S15).
 */
export type OrgModule = "pos" | "dawam" | "factory" | "payables" | "accounting";

export interface NavParent {
  labelKey: string;
  fallback: string;
  icon: LucideIcon;
  /** Prefix used to detect the active state for the whole group. */
  basePath: string;
  children: NavLeaf[];
}

export type NavEntry = NavLeaf | NavParent;

export interface NavGroup {
  labelKey: string;
  fallback: string;
  entries: NavEntry[];
}

export const isParent = (e: NavEntry): e is NavParent => "children" in e;

/** Rewards by Madar's own host, when this build has one (the production dashboard). */
export const REWARDS_URL = env.VITE_REWARDS_URL?.replace(/\/+$/, "");

/**
 * The Rewards pages: in the dashboard's sidebar when Rewards has no host of its
 * own, and Rewards by Madar's own navigation (src/rewards-app) always.
 */
export const REWARDS_LEAVES: NavLeaf[] = [
  { caps: [Cap.loyaltyMembersList], module: "pos", feature: "loyalty", to: "/rewards", labelKey: "nav.rewardsOverview", fallback: "Overview", icon: Gauge },
  { caps: [Cap.loyaltyMembersList], module: "pos", feature: "loyalty", to: "/rewards/members", labelKey: "nav.rewardsMembers", fallback: "Members", icon: Users },
  { caps: [Cap.loyaltyRead, Cap.loyaltyUse], module: "pos", feature: "loyalty", to: "/rewards/programme", labelKey: "nav.rewardsProgramme", fallback: "Programme", icon: Gift },
  { caps: [Cap.loyaltyRead], module: "pos", feature: "loyalty", to: "/rewards/card", labelKey: "nav.rewardsCard", fallback: "Card design", icon: CreditCard },
  { caps: [Cap.loyaltyMembersList], module: "pos", feature: "loyalty", to: "/rewards/notifications", labelKey: "nav.rewardsNotifications", fallback: "Notifications", icon: BellRing },
  { caps: [Cap.loyaltyRead, Cap.loyaltyUse], module: "pos", feature: "loyalty", to: "/rewards/automations", labelKey: "nav.rewardsAutomations", fallback: "Automations", icon: CalendarHeart },
];

export const NAV: NavGroup[] = [
  {
    labelKey: "nav.overview",
    fallback: "Overview",
    entries: [{ module: "pos", to: "/", labelKey: "nav.dashboard", fallback: "Dashboard", icon: LayoutDashboard }],
  },
  {
    labelKey: "nav.sell",
    fallback: "Sell",
    entries: [
      { caps: [Cap.ordersRead], module: "pos", to: "/orders", labelKey: "nav.orders", fallback: "Orders", icon: Receipt },
      { caps: [Cap.floorLayoutRead], module: "pos", feature: "floor", to: "/floor", labelKey: "nav.floor", fallback: "Floor", icon: Armchair },
      { caps: [Cap.bookingsRead], module: "pos", feature: "bookings", to: "/bookings", labelKey: "nav.bookings", fallback: "Bookings", icon: CalendarClock },
      { caps: [Cap.tillRead], module: "pos", to: "/tills", labelKey: "nav.tills", fallback: "Tills", icon: Wallet },
      // The order flow's live view: paid orders not handed over yet, per branch.
      // After Tills: a group shows its first four entries and folds the rest,
      // and the four people already use stay where they are.
      { caps: [Cap.ordersRead], module: "pos", to: "/order-flow", labelKey: "nav.orderFlow", fallback: "In progress", icon: ClipboardList },
      { caps: [Cap.customersView], module: "pos", to: "/customers", labelKey: "nav.customers", fallback: "Customers", icon: Contact },
    ],
  },
  {
    labelKey: "nav.catalog",
    fallback: "Catalog",
    entries: [
      {
        labelKey: "nav.menu",
        fallback: "Menu",
        icon: UtensilsCrossed,
        basePath: "/menu",
        children: [
          { caps: [Cap.menuItemsRead], module: "pos", to: "/menu/items", labelKey: "nav.items", fallback: "Items", icon: CupSoda },
          // POS selling shortcuts over the categories: read and written with the categories' own capabilities.
          { caps: [Cap.menuCategoriesRead], module: "pos", to: "/menu/combined", labelKey: "nav.combinedCategories", fallback: "Combined categories", icon: Combine },
          { caps: [Cap.menuItemsRead], module: "pos", to: "/menu/groups", labelKey: "nav.choiceGroups", fallback: "Choice groups", icon: ListChecks },
          // Combos are menu items (kind combo) and deals are rules over the cart;
          // both are read with menu.items.read and written with their own capability.
          { caps: [Cap.menuItemsRead], module: "pos", to: "/menu/combos", labelKey: "nav.combos", fallback: "Combos", icon: Sandwich },
          { caps: [Cap.menuItemsRead], module: "pos", to: "/menu/deals", labelKey: "nav.deals", fallback: "Deals", icon: TicketPercent },
          { caps: [Cap.menuItemsEdit], module: "pos", to: "/menu/pricing", labelKey: "nav.pricingAvailability", fallback: "Pricing & Availability", icon: SlidersHorizontal },
          { caps: [Cap.menuItemsRead], module: "pos", feature: "inventory", to: "/menu/bases", labelKey: "nav.recipeBases", fallback: "Recipe bases", icon: Layers },
          { caps: [Cap.menuItemsRead], module: "pos", feature: "inventory", to: "/menu/packaging", labelKey: "nav.packagingRules", fallback: "Packaging rules", icon: Package },
        ],
      },
      { caps: [Cap.discountsRead], module: "pos", to: "/discounts", labelKey: "nav.discounts", fallback: "Discounts", icon: BadgePercent },
    ],
  },
  {
    // Rewards by Madar: the loyalty programme, its card, its members and the
    // messages sent on the card. Settings › Loyalty moved here (it redirects).
    // `loyalty` is on Paid plans and on Free with the Rewards add-on. With its
    // own host configured (VITE_REWARDS_URL) the group is one link there.
    labelKey: "nav.rewards",
    fallback: "Rewards",
    entries: REWARDS_URL
      ? [
          {
            caps: [Cap.loyaltyMembersList, Cap.loyaltyRead],
            module: "pos",
            feature: "loyalty",
            to: "/rewards",
            href: REWARDS_URL,
            labelKey: "nav.rewardsOpen",
            fallback: "Rewards by Madar",
            icon: Gift,
          },
        ]
      : REWARDS_LEAVES,
  },
  {
    labelKey: "nav.basira",
    fallback: "Basira",
    entries: [
      { caps: [Cap.reportsRead], module: "pos", feature: "basira", to: "/basira", labelKey: "nav.basiraAsk", fallback: "Ask", icon: Telescope },
    ],
  },
  {
    labelKey: "nav.reports",
    fallback: "Reports",
    entries: [
      // Every entry on a capability; a page hides the tabs its person can't read.
      { caps: [Cap.ordersRead], module: "pos", to: "/reports/operations", labelKey: "nav.reportsOperations", fallback: "Operations", icon: TrendingUp },
      { caps: [Cap.ordersRead, Cap.inventoryRead, Cap.purchasingOrdersRead], module: "pos", to: "/reports/financial", labelKey: "nav.reportsFinancial", fallback: "Financial", icon: Coins },
      { caps: [Cap.inventoryRead], module: "pos", feature: "inventory", to: "/reports/inventory", labelKey: "nav.reportsInventory", fallback: "Inventory", icon: FileBarChart },
      { caps: [Cap.purchasingOrdersRead, Cap.purchasingBillsRead], module: "payables", feature: "inventory", to: "/reports/purchasing", labelKey: "nav.reportsPurchasing", fallback: "Purchasing", icon: ShoppingCart },
      // Tax and the audit trail: reports.legal, owner and manager by default, a manager's own branches.
      { caps: [Cap.reportsLegal], to: "/reports/legal", labelKey: "nav.reportsLegal", fallback: "Legal", icon: Scale },
      { caps: [Cap.loyaltyMembersList], module: "pos", feature: "loyalty", to: "/reports/loyalty", labelKey: "nav.reportsLoyalty", fallback: "Loyalty", icon: Star },
      // Each combo and deal as its own line (C6): reports.bundles, owner and manager by default.
      { caps: [Cap.reportsBundles], module: "pos", to: "/reports/bundles", labelKey: "nav.reportsBundles", fallback: "Bundles", icon: Shapes },
      { caps: [Cap.hrAttendanceRead], module: "dawam", feature: "dawam", to: "/reports/staff", labelKey: "nav.reportsStaff", fallback: "Staff", icon: UserRound },
      // The day's staff drinks pool, per branch. Gated on the capability that
      // lets a person record one: if you can give a staff drink, you can see
      // what the branch has already given.
      { caps: [Cap.ordersStaffDrinkRecord], module: "pos", to: "/reports/staff-pool", labelKey: "nav.reportsStaffPool", fallback: "Staff drinks", icon: CupSoda },
      // Every drawer at the branch, with its variance: till.read.branch. The route
      // answers plain till.read too, but only with the caller's own sessions.
      { caps: [Cap.tillReadBranch], module: "pos", to: "/reports/tills", labelKey: "nav.reportsTills", fallback: "Tills", icon: Wallet },
      // What the drawers' cash was paid out for, by type (owner 2026-12-12): the
      // Tills report's access, till.read.branch (the route answers plain
      // till.read with the caller's own tills only).
      { caps: [Cap.tillReadBranch], module: "pos", to: "/reports/payouts", labelKey: "nav.reportsPayouts", fallback: "Pay-outs", icon: HandCoins },
      // Paid to handed over, by branch, hour and person (the order flow): reports.read.
      { caps: [Cap.reportsRead], module: "pos", to: "/reports/order-flow", labelKey: "nav.reportsOrderFlow", fallback: "Order speed", icon: Timer },
    ],
  },
  {
    labelKey: "nav.inventory",
    fallback: "Inventory",
    entries: [
      {
        labelKey: "nav.inventory",
        fallback: "Inventory",
        icon: Boxes,
        basePath: "/inventory",
        children: [
          { caps: [Cap.inventoryRead], module: "pos", feature: "inventory", to: "/inventory/today", labelKey: "nav.invToday", fallback: "Today", icon: Home },
          { caps: [Cap.inventoryCountsRead], module: "pos", feature: "inventory", to: "/inventory/counts", labelKey: "nav.invCounts", fallback: "Stock counts", icon: ClipboardList },
          { caps: [Cap.inventoryRead], module: "pos", feature: "inventory", to: "/inventory/ingredients", labelKey: "nav.ingredients", fallback: "Ingredients", icon: Package },
          { caps: [Cap.purchasingOrdersRead, Cap.purchasingSuppliersRead], module: "pos", feature: "inventory", to: "/inventory/purchasing", labelKey: "nav.invPurchasing", fallback: "Purchasing", icon: ShoppingCart },
          { caps: [Cap.purchasingBillsRead, Cap.purchasingPaymentsRead, Cap.purchasingStatementsRead], module: "payables", feature: "inventory", to: "/inventory/payables", labelKey: "nav.invPayables", fallback: "Payables", icon: HandCoins },
          { caps: [Cap.inventoryWasteRead], module: "pos", feature: "inventory", to: "/inventory/waste", labelKey: "nav.invWaste", fallback: "Waste", icon: Trash2 },
          { caps: [Cap.inventoryTransfersRead], module: "pos", feature: "inventory", to: "/inventory/transfers", labelKey: "nav.invTransfers", fallback: "Transfers", icon: ArrowLeftRight },
          { caps: [Cap.inventoryAdjust], module: "pos", feature: "inventory", to: "/inventory/settings", labelKey: "nav.invSettings", fallback: "Settings", icon: Settings2 },
        ],
      },
    ],
  },
  {
    // The factory back office (Release D S1): its own module, paid with the
    // rest of stock (feature "inventory"), so it sits right after Inventory.
    labelKey: "nav.factory",
    fallback: "Factory",
    entries: [
      {
        labelKey: "nav.factory",
        fallback: "Factory",
        icon: Factory,
        basePath: "/factory",
        children: [
          { caps: [Cap.productionOrdersRead], module: "factory", feature: "inventory", to: "/factory/today", labelKey: "nav.factoryToday", fallback: "Today", icon: Home },
          { caps: [Cap.productionOrdersRead], module: "factory", feature: "inventory", to: "/factory/orders", labelKey: "nav.factoryOrders", fallback: "Production orders", icon: ClipboardList },
          { caps: [Cap.productionBomsRead], module: "factory", feature: "inventory", to: "/factory/products", labelKey: "nav.factoryProducts", fallback: "Products and BOMs", icon: Layers },
          { caps: [Cap.productionOrdersCreate], module: "factory", feature: "inventory", to: "/factory/plan", labelKey: "nav.factoryPlan", fallback: "Plan", icon: CalendarRange },
          { caps: [Cap.productionOrdersRead], module: "factory", feature: "inventory", to: "/factory/reports", labelKey: "nav.factoryReports", fallback: "Reports", icon: FileBarChart },
        ],
      },
    ],
  },
  {
    // The accounting ledger (Release D3 S15): its own module, paid with stock
    // and purchasing (feature "inventory"), after the factory.
    labelKey: "nav.accounting",
    fallback: "Accounting",
    entries: [
      {
        labelKey: "nav.accounting",
        fallback: "Accounting",
        icon: Landmark,
        basePath: "/accounting",
        children: [
          { caps: [Cap.accountingRead], module: "accounting", feature: "inventory", to: "/accounting/journal", labelKey: "nav.accJournal", fallback: "Journal", icon: BookOpen },
          { caps: [Cap.accountingReportsRead], module: "accounting", feature: "inventory", to: "/accounting/ledger", labelKey: "nav.accLedger", fallback: "General ledger", icon: BookText },
          { caps: [Cap.accountingReportsRead], module: "accounting", feature: "inventory", to: "/accounting/statements", labelKey: "nav.accStatements", fallback: "Financial statements", icon: Scale },
          { caps: [Cap.accountingRead], module: "accounting", feature: "inventory", to: "/accounting/accounts", labelKey: "nav.accAccounts", fallback: "Chart of accounts", icon: ListTree },
        ],
      },
    ],
  },
  {
    // Configuration is a PLACE now, not a pile scattered across the sidebar.
    // Delivery, bookings, loyalty, QR, payment methods, kitchen routing,
    // integrations and WhatsApp all live under Settings, each on its own route.
    // What stays out of it: users, orgs, branches, permissions and staff —
    // those are entities you work with all day, not rules you set once.
    labelKey: "nav.setup",
    fallback: "Setup",
    entries: [
      // Can the shop sell yet: the readiness checks, and the shop's health after the first sale.
      { caps: [Cap.orgSettingsEdit], module: "pos", to: "/setup", labelKey: "nav.shopSetup", fallback: "Shop setup", icon: ClipboardCheck },
      { to: "/settings", labelKey: "nav.settings", fallback: "Settings", icon: Settings },
      // The branch's hardware and how it talks: a canvas, so a page of its own
      // rather than a settings pane.
      { caps: [Cap.kitchenStationsEdit], module: "pos", feature: "kitchen", to: "/branch-setup", labelKey: "nav.branchSetup", fallback: "Branch setup", icon: Network },
      { caps: [Cap.orgSettingsRead, Cap.orgSettingsEdit], module: "pos", to: "/settings/staff-pool", labelKey: "nav.staffPool", fallback: "Staff drinks", icon: CupSoda },
    ],
  },
  {
    labelKey: "nav.team",
    fallback: "Team",
    entries: [
      {
        labelKey: "nav.staff",
        fallback: "Staff",
        icon: UserRound,
        basePath: "/staff",
        children: [
          // Set-up is for whoever sets the rules (hr.rules.edit, the owner by default).
          { setup: true, caps: [Cap.hrRulesEdit], module: "dawam", feature: "dawam", to: "/staff/setup", labelKey: "nav.staffSetup", fallback: "Set-up", icon: ListChecks },
          { caps: [Cap.hrStaffRead], module: "dawam", feature: "dawam", to: "/staff/employees", labelKey: "nav.employees", fallback: "Employees", icon: UserRound },
          { caps: [Cap.hrAttendanceRead], module: "dawam", feature: "dawam", to: "/staff/attendance", labelKey: "nav.attendance", fallback: "Attendance", icon: CalendarClock },
          // "Work shifts" (staff scheduling) — distinct from /tills, the sales sessions.
          { caps: [Cap.hrScheduleRead], module: "dawam", feature: "dawam", to: "/staff/shifts", labelKey: "nav.workShifts", fallback: "Work shifts", icon: CalendarRange },
          { caps: [Cap.hrAttendanceRead], module: "dawam", feature: "dawam", to: "/staff/team", labelKey: "nav.team", fallback: "Team", icon: Users },
          {
            // The same rights the page decides with (approvals-page `can`), attendance edits included.
            caps: [Cap.hrLeaveEdit, Cap.hrAttendanceEdit, Cap.hrAdvancesDecide, Cap.hrScheduleEdit, Cap.hrShiftCoverConfirm, Cap.hrOvertimeApprove, Cap.hrPayrollRun],
            module: "dawam", feature: "dawam", to: "/staff/approvals", labelKey: "nav.approvals", fallback: "Approvals", icon: ListChecks,
          },
          { caps: [Cap.hrScheduleRead], module: "dawam", feature: "dawam", to: "/staff/schedule", labelKey: "nav.schedule", fallback: "Schedule", icon: CalendarClock },
          { caps: [Cap.hrLeaveRead], module: "dawam", feature: "dawam", to: "/staff/requests", labelKey: "nav.requests", fallback: "Requests", icon: Inbox },
          // The same run as the staff app's Payroll tab (Dawam PAY-4): one
          // server-side state, so approving in either place is the same act.
          { caps: [Cap.hrPayrollRead, Cap.hrPayrollRun], module: "dawam", feature: "dawam", to: "/staff/payroll", labelKey: "nav.payroll", fallback: "Payroll", icon: Coins },
          // Attendance, labour against sales, payroll history and advances (DSH-3).
          { caps: [Cap.hrAttendanceRead, Cap.hrPayrollRead], module: "dawam", feature: "dawam", to: "/staff/reports", labelKey: "nav.staffReports", fallback: "Reports", icon: FileBarChart },
          // Setting the rules is the owner's (hr.rules.edit, every branch); a
          // branch manager sees them read-only (hr.rules.view).
          { caps: [Cap.hrRulesEdit, Cap.hrRulesView], module: "dawam", feature: "dawam", to: "/staff/rules", labelKey: "nav.attendanceRules", fallback: "Rules", icon: Scale },
        ],
      },
    ],
  },
  {
    labelKey: "nav.admin",
    fallback: "Administration",
    entries: [
      { to: "/orgs", labelKey: "nav.orgs", fallback: "Organizations", icon: Building2, superAdminOnly: true },
      { caps: [Cap.branchesRead], to: "/branches", labelKey: "nav.branches", fallback: "Branches", icon: Store },
      { caps: [Cap.branchesEdit, Cap.tillOpen], module: "pos", to: "/devices", labelKey: "nav.devices", fallback: "Devices", icon: Tablet },
      { caps: [Cap.staffUsersRead, Cap.staffPermissionsRead], to: "/access/users", labelKey: "nav.usersPermissions", fallback: "Users & Permissions", icon: Users },
    ],
  },
];

/**
 * Whether a nav leaf shows for this person, in an org with these modules on.
 * `setupIncomplete` is true only once the set-up checklist is known unfinished.
 * `plan` is the org's plan; unknown reads as Paid.
 */
export const leafVisible = (
  leaf: NavLeaf,
  authz: Authz,
  modules?: readonly string[],
  setupIncomplete = false,
  plan?: string | null,
): boolean => {
  if (leaf.module && modules && !modules.includes(leaf.module)) return false;
  if (leaf.feature && !orgHasFeature(plan, leaf.feature)) return false;
  if (leaf.setup) return setupIncomplete && authz.canAny(...(leaf.caps ?? []));
  if (leaf.superAdminOnly) return authz.platform;
  if (leaf.caps) return authz.canAny(...leaf.caps);
  return true;
};

/**
 * Pages that belong to a module but have no nav leaf of their own (old
 * aliases, settings sub-pages, detail routes). Matched like the leaves.
 */
const EXTRA_MODULE_ROUTES: Array<[string, OrgModule]> = [
  ["/staff", "dawam"],
  ["/analytics", "pos"],
  ["/insights", "pos"],
  ["/inventory", "pos"],
  ["/factory", "factory"],
  ["/inventory/payables", "payables"],
  ["/reports/purchasing", "payables"],
  ["/settings/purchasing", "payables"],
  ["/accounting", "accounting"],
  ["/settings/accounting", "accounting"],
  ["/menu", "pos"],
  ["/delivery", "pos"],
  ["/kitchen", "pos"],
  ["/qr", "pos"],
  ["/shifts", "pos"],
  ["/reports/sales", "pos"],
  ["/settings/bookings", "pos"],
  ["/settings/brand", "pos"],
  ["/settings/links", "pos"],
  ["/settings/links-qr", "pos"],
  ["/settings/combos", "pos"],
  ["/settings/integrations", "pos"],
  ["/settings/delivery", "pos"],
  ["/settings/delivery-zones", "pos"],
  ["/settings/kitchen-routing", "pos"],
  ["/settings/kitchen-stations", "pos"],
  ["/settings/payment-methods", "pos"],
  ["/settings/plan", "pos"],
  ["/settings/qr", "pos"],
  ["/settings/who-serving", "pos"],
  ["/settings/printing", "pos"],
  ["/settings/tills", "pos"],
];

const MODULE_ROUTES: Array<[string, OrgModule]> = [
  ...NAV.flatMap((g) => g.entries.flatMap((e) => (isParent(e) ? e.children : [e])))
    // "/" is the home redirect, which routes a Dawam-only org itself.
    .filter((l): l is NavLeaf & { module: OrgModule } => !!l.module && l.to !== "/")
    .map((l): [string, OrgModule] => [l.to, l.module]),
  ...EXTRA_MODULE_ROUTES,
];

/**
 * The module a URL path belongs to (PS-2), for route gating: the longest
 * tagged prefix on a segment boundary, so `/reports/staff-pool` is POS while
 * `/reports/staff` is Dawam. Undefined = every org.
 */
export function moduleOfPath(pathname: string): OrgModule | undefined {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  let best: [string, OrgModule] | undefined;
  for (const r of MODULE_ROUTES) {
    if (path === r[0] || path.startsWith(`${r[0]}/`)) {
      if (!best || r[0].length > best[0].length) best = r;
    }
  }
  return best?.[1];
}

/**
 * Pages of a plan feature that have no nav leaf of their own (settings panes,
 * old aliases, detail routes), matched like the leaves. A settings pane is
 * tagged here AND in `SETTINGS_NAV`; settings-nav.test.ts keeps the two equal.
 */
const EXTRA_FEATURE_ROUTES: Array<[string, Feature]> = [
  ["/staff", "dawam"],
  ["/inventory", "inventory"],
  ["/factory", "inventory"],
  ["/inventory/payables", "inventory"],
  ["/reports/purchasing", "inventory"],
  ["/settings/purchasing", "inventory"],
  ["/accounting", "inventory"],
  ["/settings/accounting", "inventory"],
  ["/insights/inventory-reports", "inventory"],
  ["/menu/recipes", "inventory"],
  ["/delivery", "online"],
  ["/kitchen", "kitchen"],
  ["/settings/bookings", "bookings"],
  ["/settings/brand", "branding"],
  // NOT "/settings/links-qr" (nor its old addresses "/settings/links",
  // "/settings/qr" and "/qr"): every plan opens it, for its "Menu (no prices)"
  // section and code; the links page and the paid codes lock themselves on Free.
  ["/settings/delivery", "online"],
  ["/settings/delivery-zones", "online"],
  ["/settings/integrations", "online"],
  ["/settings/kitchen-routing", "kitchen"],
  ["/settings/kitchen-stations", "kitchen"],
];

const FEATURE_ROUTES: Array<[string, Feature]> = [
  ...NAV.flatMap((g) => g.entries.flatMap((e) => (isParent(e) ? e.children : [e])))
    .filter((l): l is NavLeaf & { feature: Feature } => !!l.feature && l.to !== "/")
    .map((l): [string, Feature] => [l.to, l.feature]),
  ...EXTRA_FEATURE_ROUTES,
];

/**
 * The plan feature a URL path needs, or undefined when every plan has it: the
 * longest tagged prefix on a segment boundary, like {@link moduleOfPath}.
 */
export function featureOfPath(pathname: string): Feature | undefined {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  let best: [string, Feature] | undefined;
  for (const r of FEATURE_ROUTES) {
    if (path === r[0] || path.startsWith(`${r[0]}/`)) {
      if (!best || r[0].length > best[0].length) best = r;
    }
  }
  return best?.[1];
}
