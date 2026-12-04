import { getTranslatedName } from "@/lib/translation";

import type { CatalogItem } from "./types";

/** A single-price item's placeholder size: where its price lives, never a choice. */
const ONE_SIZE = "one_size";

/**
 * The variants a menu card names under the item (owner, 2026-12-04): what the
 * customer will be asked to choose between, so "Pepsi" reads "Regular · Diet"
 * and a coffee reads "Single · Double · Iced" before anyone opens it.
 *
 *  - an item with two or more sizes names its sizes;
 *  - otherwise an item with a REQUIRED choice (a "Pepsi Type") names that
 *    group's options, the first such group when there are several;
 *  - anything else names nothing: optional extras are not variants, a dose is
 *    an amount, and a combo's slots are shown by its own sheet.
 *
 * One variant is not a choice and is not shown.
 */
export function itemVariants(item: CatalogItem, lang: string): string[] {
  if (item.kind === "combo") return [];
  // A menu read from another source (the menu display) may leave a list out.
  const sizes = (item.sizes ?? []).map((s) => s.label).filter((label) => label !== ONE_SIZE);
  if (sizes.length >= 2) return sizes;
  // A dose group is dialled in an amount, not picked from its option.
  const pricing = item.pricing as { groups?: { id: string; amount?: unknown }[] } | null | undefined;
  const doses = new Set((pricing?.groups ?? []).filter((g) => g.amount != null).map((g) => g.id));
  const group = (item.modifier_groups ?? []).find(
    (g) => (g.is_required || g.min_selections >= 1) && !doses.has(g.group_id) && g.options.length >= 2,
  );
  return group ? group.options.map((o) => getTranslatedName(o, lang)) : [];
}
