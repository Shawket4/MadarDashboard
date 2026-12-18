/**
 * The public menu is shown by category first (the manager's order), then A
 * to Z by the name the reader sees inside each category (owner, 2026-12-04):
 * the ordering site, the QR table menu and the price-less menu all draw this
 * one component. The order is madar-shared's, through the wasm
 * (`inItemOrder`), in the page's own language.
 */
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DeliveryMenu } from "@/data/api/generated/models/deliveryMenu";
import { MOCK_PUBLIC_MENU } from "@/data/api/mock/data";

// The category rail tracks scrolling; jsdom has no layout to observe.
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const i18n = (await import("@/i18n")).default;
const { MenuStep } = await import("./menu-step");

const template = MOCK_PUBLIC_MENU.items[0];
const item = (id: string, name: string, ar: string | null, category_id: string | null) => ({
  ...template,
  id,
  name,
  name_translations: ar ? { ar } : {},
  category_id,
});
const category = (id: string, name: string, ar: string, display_order: number) => ({
  id,
  name,
  name_translations: { ar },
  image_url: null,
  display_order,
});

/**
 * As a server that still lists A to Z by the English name would send it: the
 * page must not depend on the order the rows arrive in.
 */
const MENU = {
  ...MOCK_PUBLIC_MENU,
  // The manager's order: Food, then Hot drinks and Cold drinks tied (in
  // English C < H; in Arabic «مشروبات باردة» < «مشروبات ساخنة» too), Desserts.
  categories: [
    category("c-cold", "Cold drinks", "مشروبات باردة", 1),
    category("c-desserts", "Desserts", "حلويات", 2),
    category("c-food", "Food", "مأكولات", 0),
    category("c-hot", "Hot drinks", "مشروبات ساخنة", 1),
  ],
  items: [
    item("i-americano", "Americano", "أمريكانو", "c-hot"),
    item("i-brownie", "Brownie", "براوني", "c-desserts"),
    item("i-gift", "Gift card", "بطاقة هدية", null),
    item("i-iced", "Iced coffee", "قهوة مثلجة", "c-cold"),
    item("i-juice", "Orange juice", "عصير برتقال", "c-cold"),
    item("i-salad", "Salad", "سلطة", "c-food"),
    item("i-sandwich", "Sandwich", "ساندوتش", "c-food"),
    item("i-tea", "Tea", "شاي", "c-hot"),
    item("i-water", "Water", null, "c-cold"),
  ],
} as unknown as DeliveryMenu;

const names = (menu: DeliveryMenu, lang: "en" | "ar") =>
  menu.items.map((i) => (lang === "ar" ? ((i.name_translations as Record<string, string>).ar ?? i.name) : i.name));

/** The item names on the page, top to bottom. */
function shown(menu: DeliveryMenu, lang: "en" | "ar"): string[] {
  const all = new Set(names(menu, lang));
  const seen: string[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? "";
    // A name is drawn once per card; the first time it is met is its place.
    if (all.has(text) && !seen.includes(text)) seen.push(text);
  }
  return seen;
}

function renderMenu(menu: DeliveryMenu) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MenuStep
        branchId="br_zamalek"
        channel="pickup"
        menu={menu}
        countByItem={{}}
        onAdd={() => {}}
        query=""
        onQueryChange={() => {}}
        browseOnly
        menuMode
      />
    </QueryClientProvider>,
  );
}

describe("the public menu's order", () => {
  afterEach(async () => {
    // Unmount first: a language switch under a mounted tree re-renders it outside act.
    cleanup();
    await i18n.changeLanguage("en");
  });

  it("is by category in the manager's order, then A to Z, in English", async () => {
    await i18n.changeLanguage("en");
    renderMenu(MENU);
    expect(shown(MENU, "en")).toEqual([
      // Food (0)
      "Salad",
      "Sandwich",
      // Cold drinks, Hot drinks (both 1)
      "Iced coffee",
      "Orange juice",
      "Water",
      "Americano",
      "Tea",
      // Desserts (2)
      "Brownie",
      // No category: last.
      "Gift card",
    ]);
    expect(screen.getAllByText("Food").length).toBeGreaterThan(0);
  });

  it("is A to Z by the Arabic names for a reader in Arabic", async () => {
    await i18n.changeLanguage("ar");
    renderMenu(MENU);
    expect(shown(MENU, "ar")).toEqual([
      // مأكولات: ساندوتش (س then ا) before سلطة (س then ل).
      "ساندوتش",
      "سلطة",
      // مشروبات باردة: Water (untranslated, Latin) first, then عصير, قهوة.
      "Water",
      "عصير برتقال",
      "قهوة مثلجة",
      // مشروبات ساخنة: أمريكانو (أ U+0623) before شاي (ش U+0634).
      "أمريكانو",
      "شاي",
      // حلويات
      "براوني",
      "بطاقة هدية",
    ]);
  });

  it("does not depend on the order the server sent the rows in", async () => {
    await i18n.changeLanguage("en");
    const reversed = { ...MENU, items: [...MENU.items].reverse(), categories: [...MENU.categories].reverse() };
    renderMenu(reversed as DeliveryMenu);
    expect(shown(MENU, "en").slice(0, 3)).toEqual(["Salad", "Sandwich", "Iced coffee"]);
  });
});
