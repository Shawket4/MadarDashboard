/* eslint-disable */
// @ts-nocheck
import type { CreateCombinedCategoryRequestNameTranslations } from './createCombinedCategoryRequestNameTranslations';

export interface CreateCombinedCategoryRequest {
  /**
     * Omit for the organization's; name a branch for one of its own.
     * @nullable
     */
  branch_id?: string | null;
  /** The member categories, in order. */
  category_ids?: string[];
  /**
     * A key of the built-in catalogue of category pictures, if one is picked.
     * @nullable
     */
  image_catalog_key?: string | null;
  name: string;
  /** @nullable */
  name_translations?: CreateCombinedCategoryRequestNameTranslations;
  org_id: string;
}
