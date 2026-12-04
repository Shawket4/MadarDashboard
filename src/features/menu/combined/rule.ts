/**
 * Combined categories, as madar-shared rules them (madar-catalog `combined`,
 * run through the wasm): which ones a manager lists and in what order, which
 * a branch hides, what a till shows for each (its name, its headed sections,
 * its picture) and when a till shows none of it. The page asks; it never
 * sorts, filters or names a combined category itself.
 */
import type { Category, CombinedCategory, MenuItem } from "@/data/api/generated/models";
import {
  type CombinedCategoryIn,
  type CombinedMenuCategory,
  type CombinedMenuItem,
  type CombinedPictureSource,
  type OrderCategory,
  rules,
} from "@/lib/rules";
import { categoryPictureKind } from "../category-picture";

/** What the rule reads of a combined category: the API's row, or a draft of one. */
export type CombinedInput = Pick<CombinedCategory, "id" | "name"> &
  Partial<Pick<CombinedCategory, "name_translations" | "branch_id" | "display_order" | "category_ids" | "hidden_branch_ids" | "image_catalog_key">>;

/** One member category as a till lays it out: its heading and its items. */
export interface TillSection {
  category_id: string;
  name: string;
  item_ids: string[];
}

/** The picture a till draws for a combined category. */
export interface TillPicture {
  source: CombinedPictureSource;
  /** The catalogue kind to draw (`override_catalog`, `matched`). */
  catalog_key?: string | null;
  /** The member category whose picture this is (`category`). */
  category_id?: string | null;
}

/** A combined category as a till shows it: never without something to sell. */
export interface TillCombined {
  id: string;
  /** Its name as the reader sees it. */
  name: string;
  sections: TillSection[];
  picture: TillPicture;
}

/** One row of a manager's list. */
export interface ListedCombined<T> {
  combined: T;
  /** The branch asked about hides it (an organisation's one only). */
  hidden: boolean;
}

/**
 * The combined categories a manager lists, in order. No branch: the
 * organisation's. A branch: the organisation's (each flagged when that
 * branch hides it), then that branch's own.
 */
export function listedCombined<T extends CombinedInput>(all: readonly T[], branchId: string | null, lang: string): ListedCombined<T>[] {
  return rules
    .combined_listed(all as unknown as CombinedCategoryIn[], branchId, lang)
    .map((l) => ({ combined: all[l.index], hidden: l.hidden }));
}

/**
 * A branch's list in its two parts. The rule answers the organisation's
 * first and then the branch's own, so the organisation's are as many rows as
 * the organisation's own list holds.
 */
export function branchListedCombined<T extends CombinedInput>(
  all: readonly T[],
  branchId: string,
  lang: string,
): { fromOrganisation: ListedCombined<T>[]; own: ListedCombined<T>[] } {
  const listed = listedCombined(all, branchId, lang);
  const organisations = rules.combined_listed(all as unknown as CombinedCategoryIn[], null, lang).length;
  return { fromOrganisation: listed.slice(0, organisations), own: listed.slice(organisations) };
}

type MenuCategory = Pick<Category, "id" | "name"> & Partial<Pick<Category, "name_translations" | "is_active" | "deleted_at" | "resolved_image">>;
type SoldItem = Pick<MenuItem, "id"> & Partial<Pick<MenuItem, "category_id" | "is_active" | "deleted_at">>;

/**
 * What the tills of `branchId` (none: a branch with no setup of its own) show
 * for these combined categories, in order. One with nothing to sell (no
 * member, members that are off or deleted, no item on sale) is not in the
 * answer.
 */
export function tillCombined(
  all: readonly CombinedInput[],
  branchId: string | null,
  categories: readonly MenuCategory[],
  items: readonly SoldItem[],
  lang: string,
): TillCombined[] {
  // The rule borrows a member's picture only where the reader has one for it.
  const cats = categories.map((c) => ({ ...c, has_picture: categoryPictureKind(c.resolved_image) !== "none" }));
  return rules.combined_shown(
    all as unknown as CombinedCategoryIn[],
    branchId,
    cats as unknown as CombinedMenuCategory[],
    items as unknown as CombinedMenuItem[],
    lang,
  ) as TillCombined[];
}

/** `categories` in the order the POS shows them to a reader in `lang` (madar-catalog `order`). */
export function inTillOrder<T extends OrderCategory>(categories: readonly T[], lang: string): T[] {
  return rules.category_order([...categories], lang).map((i) => categories[i]);
}
