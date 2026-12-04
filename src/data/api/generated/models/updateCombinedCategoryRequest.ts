/* eslint-disable */
// @ts-nocheck
import type { UpdateCombinedCategoryRequestNameTranslations } from './updateCombinedCategoryRequestNameTranslations';

export interface UpdateCombinedCategoryRequest {
  /**
     * The whole member list, in order (it replaces the old one).
     * @nullable
     */
  category_ids?: string[] | null;
  /**
     * A catalogue key picks a picture; `null` goes back to the automatic one.
     * @nullable
     */
  image_catalog_key?: string | null;
  /** @nullable */
  name?: string | null;
  /** @nullable */
  name_translations?: UpdateCombinedCategoryRequestNameTranslations;
}
