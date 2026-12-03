/* eslint-disable */
// @ts-nocheck
import type { CategoryImageKind } from './categoryImageKind';

/**
 * The built-in catalogue of category pictures.
 */
export interface CategoryImageCatalog {
  /** Every kind, in the order to list them. */
  kinds: CategoryImageKind[];
  /**
     * Raised whenever a kind, its terms or its art changes.
     * @minimum 0
     */
  version: number;
}
