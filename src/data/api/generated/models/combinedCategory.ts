/* eslint-disable */
// @ts-nocheck
import type { CombinedCategoryNameTranslations } from './combinedCategoryNameTranslations';

/**
 * A combined category as a manager set it.
 */
export interface CombinedCategory {
  /**
     * Null: the whole organization's, shown at every branch that does not
     * hide it. Set: it exists at that branch only.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * The member categories, in the manager's order. Deleted categories are
     * left out; one that is switched off stays listed and is not shown.
     */
  category_ids: string[];
  created_at: string;
  /**
     * The manager's order within its scope (lower first); ties break on the
     * name, then the id. The organization's come before a branch's own.
     */
  display_order: number;
  /** The branches whose tills do not show this (an organization's only). */
  hidden_branch_ids: string[];
  id: string;
  /**
     * The manager's pick from the built-in catalogue of category pictures
     * (`GET /category-images`); null when none is picked: the till then
     * draws the kind its name matches, else a member category's picture.
     * @nullable
     */
  image_catalog_key?: string | null;
  name: string;
  name_translations: CombinedCategoryNameTranslations;
  org_id: string;
  updated_at: string;
}
