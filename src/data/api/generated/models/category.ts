/* eslint-disable */
// @ts-nocheck
import type { AssetGroupRef } from './assetGroupRef';
import type { CategoryImage } from './categoryImage';
import type { CategoryNameTranslations } from './categoryNameTranslations';

export interface Category {
  created_at: string;
  /** @nullable */
  deleted_at?: string | null;
  /**
     * Drag-and-drop position (lower first); ties break on name. Set via
     * `PUT /categories/order`.
     */
  display_order: number;
  id: string;
  image?: AssetGroupRef | null;
  /**
     * The kind of the built-in catalogue the shop pinned this category to
     * (`PUT /categories/{id}/image`); null when it pinned none.
     * @nullable
     */
  image_catalog_key?: string | null;
  /** @nullable */
  image_url?: string | null;
  is_active: boolean;
  name: string;
  name_translations: CategoryNameTranslations;
  org_id: string;
  resolved_image?: CategoryImage | null;
  updated_at: string;
}
