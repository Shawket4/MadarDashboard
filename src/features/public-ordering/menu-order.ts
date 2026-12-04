import { type OrderCategory, type OrderItem, rules } from "@/lib/rules";

/**
 * `categories` in the order the POS shows them to a reader in `lang`:
 * the dashboard's drag order (`display_order`), then the name the reader
 * sees, then the id — madar-shared's rule (madar-catalog `order`), run
 * through the wasm, never a TypeScript copy. The server already sends them
 * in this order for an English reader; an Arabic one can break a tie the
 * other way, so the page asks again in its own language.
 */
export function inMenuOrder<T extends OrderCategory>(categories: readonly T[], lang: string): T[] {
  return rules.category_order([...categories], lang).map((i) => categories[i]);
}

/** A menu item as the API sends it: what the items' rule reads. */
export interface MenuOrderItem {
  id: string;
  name: string;
  name_translations?: unknown;
  category_id?: string | null;
}

/** A category as the API sends it: what the items' rule reads. */
export interface MenuOrderCategory {
  id: string;
  name: string;
  name_translations?: unknown;
  display_order?: number | null;
  /** `false`: switched off, so its items hold no place under it. */
  is_active?: boolean | null;
}

/**
 * `items` in the order the menu is shown to a reader in `lang`: by category
 * (the manager's order, `inMenuOrder`'s), then A to Z by the name the reader
 * sees, then the id; an item whose category is not in `categories`, or is
 * switched off there, after the rest. madar-shared's rule (madar-catalog
 * `order::item_order`), run through the wasm, never a TypeScript copy. The
 * server lists items in this order for an English reader; a page in Arabic
 * asks again, so each category reads A to Z in Arabic.
 *
 * `categories` is the reader's category list (deleted ones left out).
 */
export function inItemOrder<T extends MenuOrderItem>(
  items: readonly T[],
  categories: readonly MenuOrderCategory[],
  lang: string,
): T[] {
  // Only what the rule reads crosses into the wasm: a menu row carries its
  // sizes, groups and pricing, which the rule would only skip.
  const keys: OrderItem[] = items.map((i) => ({
    id: i.id,
    name: i.name,
    name_translations: translations(i.name_translations),
    category_id: i.category_id ?? undefined,
  }));
  const places: OrderCategory[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    name_translations: translations(c.name_translations),
    display_order: c.display_order ?? undefined,
    is_active: c.is_active ?? undefined,
  }));
  return rules.item_order(keys, places, lang).map((i) => items[i]);
}

/** The API's `name_translations` (an object, or nothing) as the rule takes it. */
function translations(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}
