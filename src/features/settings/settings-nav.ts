/**
 * What lives under Settings, and in what order.
 *
 * The rule for being here: it is **configuration** — a rule the business sets
 * once and the system then follows. Users, organisations, branches, permissions
 * and staff are deliberately NOT here: those are entities you create, edit and
 * delete all day, and they keep their own top-level pages.
 *
 * Each entry is a real route, so every pane is deep-linkable and the browser's
 * back button works the way an admin expects.
 */
import type { LucideIcon } from "lucide-react";
import {
  ChefHat,
  Gem,
  CupSoda,
  HandPlatter,
  Image as ImageIcon,
  CreditCard,
  Layers,
  MessageCircle,
  Palette,
  Plug,
  Printer,
  ShoppingCart,
  ReceiptText,
  Landmark,
  QrCode,
  Truck,
  Utensils,
  Sandwich,
} from "lucide-react";
import type { OrgModule } from "@/config/nav";
import type { Authz } from "@/data/authz/use-authz";
import { Cap, type Capability } from "@/generated/capabilities";
import { type Feature } from "@/generated/plans";
import { orgHasFeature } from "@/lib/plan-features";

export interface SettingsLeaf {
  to: string;
  labelKey: string;
  fallback: string;
  descKey: string;
  desc: string;
  icon: LucideIcon;
  /** Visible when ANY is held. Omitted = everyone. Never a role. */
  caps?: Capability[];
  /** Visible only when EVERY one is held (a pane whose save needs them all). */
  allCaps?: Capability[];
  superAdminOnly?: boolean;
  /** The org module this pane configures (PS-3). Omitted = every org. */
  module?: OrgModule;
  /** The plan feature this pane needs (`generated/plans.ts`). Omitted = every plan. */
  feature?: Feature;
  /** Shown only to a Free org (Settings › Plan). */
  freeOnly?: boolean;
}

export interface SettingsGroup {
  labelKey: string;
  fallback: string;
  items: SettingsLeaf[];
}

export const SETTINGS_NAV: SettingsGroup[] = [
  {
    labelKey: "settings.groupThisApp",
    fallback: "This app",
    items: [
      {
        to: "/settings",
        labelKey: "settings.appearance",
        fallback: "Appearance",
        descKey: "settings.appearanceDesc",
        desc: "Theme and language for this device.",
        icon: Palette,
      },
      {
        // Free plan only: which till each branch sells on. Switching is the
        // owner's; the pane says so for anyone else who opens it.
        to: "/settings/plan",
        module: "pos",
        freeOnly: true,
        caps: [Cap.orgSettingsRead],
        labelKey: "settings.plan",
        fallback: "Plan",
        descKey: "settings.planDesc",
        desc: "Your Free plan, and which till each branch sells on.",
        icon: Gem,
      },
      {
        // A manager owns their own mark and their own links; everything else
        // about an organisation stays super-admin territory.
        to: "/settings/brand",
        module: "pos",
        feature: "branding",
        labelKey: "settings.brand",
        fallback: "Brand",
        descKey: "settings.brandDesc",
        desc: "Your mark and your links, on receipts and on your customers' loyalty cards.",
        icon: ImageIcon,
      },
    ],
  },
  {
    labelKey: "settings.groupChannels",
    fallback: "Ways to sell",
    items: [
      {
        to: "/settings/delivery",
        module: "pos",
        feature: "online",
        caps: [Cap.deliverySettingsRead],
        labelKey: "nav.delivery",
        fallback: "Delivery",
        descKey: "settings.deliveryDesc",
        desc: "Hours, fees, channels and zone rings.",
        icon: Truck,
      },
      {
        to: "/settings/bookings",
        module: "pos",
        feature: "bookings",
        // Saving the booking rules needs `delivery.settings.edit` at the branch
        // as well as `bookings.edit` (sweep CUST-B8), so the pane shows only
        // with both: a teller or waiter lacks the first by default.
        allCaps: [Cap.bookingsEdit, Cap.deliverySettingsEdit],
        labelKey: "nav.bookings",
        fallback: "Bookings",
        descKey: "settings.bookingsDesc",
        desc: "Slots, party sizes, holds and the phone code.",
        icon: Utensils,
      },
      {
        // The shop's addresses and every code that opens them, on one page
        // (it replaced Links page and QR codes, 2026-11-06). Every plan opens
        // it: its "Menu (no prices)" section and code are on Free too, and the
        // links page and the ordering, booking and table codes lock themselves
        // there (the paid `branding` and `online` features).
        to: "/settings/links-qr",
        module: "pos",
        labelKey: "settings.linksAndQr",
        fallback: "Links & QR codes",
        descKey: "settings.linksAndQrDesc",
        desc: "Your links page, your menu and every QR code: tables, counters, posters, receipts.",
        icon: QrCode,
      },
    ],
  },
  {
    labelKey: "settings.groupMenu",
    fallback: "Menu",
    items: [
      {
        // Where combos and deals are sold: one switch per channel for the whole
        // org, with branch exceptions (owner answer §11.1), and the margin floor.
        to: "/settings/combos",
        module: "pos",
        labelKey: "nav.combosSettings",
        fallback: "Combos and deals",
        descKey: "settings.combosDesc",
        desc: "Where combos and deals are sold, per channel and branch, and the margin that warns you.",
        icon: Sandwich,
        caps: [Cap.orgSettingsRead, Cap.menuCombosEdit],
      },
    ],
  },
  {
    labelKey: "settings.groupTakingMoney",
    fallback: "Taking money",
    items: [
      {
        to: "/settings/payment-methods",
        module: "pos",
        labelKey: "nav.paymentMethods",
        fallback: "Payment methods",
        descKey: "settings.paymentMethodsDesc",
        desc: "What a till may accept, and which of them is cash.",
        icon: CreditCard,
        caps: [Cap.paymentMethodsEdit],
      },
      {
        // Money given away rather than taken, which is why it sits here: a
        // staff drink is stock off the shelf with no sale against it.
        to: "/settings/staff-pool",
        module: "pos",
        labelKey: "nav.staffPool",
        fallback: "Staff drinks",
        descKey: "settings.staffPoolDesc",
        desc: "How many drinks a branch may give its own people in a day, and which items count.",
        icon: CupSoda,
        caps: [Cap.orgSettingsRead, Cap.orgSettingsEdit],
      },
      {
        // Who each sale is credited to: the business's rule (the owner saves
        // it), with a branch's own rule set on the branch. Read-only for
        // anyone without org.settings.edit.
        to: "/settings/who-serving",
        module: "pos",
        labelKey: "settings.whoServing",
        fallback: "Who's serving",
        descKey: "settings.whoServingDesc",
        desc: "When the till asks who served a sale.",
        icon: HandPlatter,
        caps: [Cap.orgSettingsRead],
      },
      {
        // When the till prints kitchen chits: the business's rule (the owner
        // saves it); a branch and each till may override it.
        to: "/settings/printing",
        module: "pos",
        labelKey: "settings.printing",
        fallback: "Printing",
        descKey: "settings.printingDesc",
        desc: "When the till prints kitchen chits.",
        icon: Printer,
        caps: [Cap.orgSettingsRead],
      },
      // What the till shows after a teller closes it (Release D S13): a business
      // setting like Printing, so it sits with the other till rules.
      {
        to: "/settings/tills",
        module: "pos",
        labelKey: "tillClose.nav",
        fallback: "Tills",
        descKey: "tillClose.navDesc",
        desc: "What a till shows when it is closed.",
        icon: ReceiptText,
        caps: [Cap.orgSettingsRead],
      },
    ],
  },
  {
    labelKey: "settings.groupKitchen",
    fallback: "Kitchen",
    items: [
      {
        to: "/settings/kitchen-stations",
        module: "pos",
        feature: "kitchen",
        caps: [Cap.kitchenStationsEdit],
        labelKey: "nav.kitchenStations",
        fallback: "Stations",
        descKey: "settings.stationsDesc",
        desc: "The screens a ticket can be routed to.",
        icon: ChefHat,
      },
      {
        to: "/settings/kitchen-routing",
        module: "pos",
        feature: "kitchen",
        caps: [Cap.kitchenStationsEdit],
        labelKey: "nav.kitchenRouting",
        fallback: "Order routing",
        descKey: "settings.routingDesc",
        desc: "Which items print or show where.",
        icon: Layers,
      },
    ],
  },
  {
    // Stock rules that are not the till's or the kitchen's: purchasing approval
    // and supplier bill rules (Release D S8), owner-only like the other business rules.
    labelKey: "settings.groupStock",
    fallback: "Stock and suppliers",
    items: [
      {
        to: "/settings/purchasing",
        module: "payables",
        feature: "inventory",
        labelKey: "nav.settingsPurchasing",
        fallback: "Purchasing",
        descKey: "nav.settingsPurchasingDesc",
        desc: "Order approval and supplier bill rules.",
        icon: ShoppingCart,
        caps: [Cap.orgSettingsEdit, Cap.purchasingOrdersRead],
      },
    ],
  },
  {
    // The books (Release D3 S15): start and lock dates, account mapping, and
    // the documents not posted yet. The owner's.
    labelKey: "settings.groupAccounting",
    fallback: "Accounting",
    items: [
      {
        to: "/settings/accounting",
        module: "accounting",
        feature: "inventory",
        labelKey: "nav.settingsAccounting",
        fallback: "Accounting",
        descKey: "nav.settingsAccountingDesc",
        desc: "Start and lock dates, account mapping and documents not posted.",
        icon: Landmark,
        caps: [Cap.accountingSettingsEdit],
      },
    ],
  },
  {
    labelKey: "settings.groupSystem",
    fallback: "System",
    items: [
      {
        to: "/settings/integrations",
        module: "pos",
        feature: "online",
        labelKey: "nav.integrations",
        fallback: "Integrations",
        descKey: "settings.integrationsDesc",
        desc: "Services Madar talks to on your behalf.",
        icon: Plug,
        caps: [Cap.integrationsRead],
      },
      {
        to: "/settings/whatsapp",
        labelKey: "nav.whatsapp",
        fallback: "WhatsApp",
        descKey: "settings.whatsappDesc",
        desc: "The number that sends codes and order updates.",
        icon: MessageCircle,
        superAdminOnly: true,
      },
    ],
  },
];

/**
 * The entries this person may see, in an org with these modules on. A pane
 * of a switched-off module is gone (a Dawam-only org has no delivery, till
 * or kitchen to configure); until the modules are known, none shows. A pane
 * of a feature the plan lacks is gone too; unknown plan reads as Paid.
 */
export const visibleSettings = (authz: Authz, modules: readonly string[], plan?: string | null): SettingsGroup[] =>
  SETTINGS_NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => {
      if (i.module && !modules.includes(i.module)) return false;
      if (i.feature && !orgHasFeature(plan, i.feature)) return false;
      if (i.freeOnly && plan !== "free") return false;
      if (i.superAdminOnly) return authz.platform;
      if (i.allCaps && !i.allCaps.every((c) => authz.can(c))) return false;
      if (i.caps) return authz.canAny(...i.caps);
      return true;
    }),
  })).filter((g) => g.items.length > 0);

