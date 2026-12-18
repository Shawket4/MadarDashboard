/* eslint-disable */
// @ts-nocheck
import type { StockEffect } from './stockEffect';

/**
 * Stock: the effect, and the ingredient category a `replace` swaps.
 */
export interface StockRule {
  /**
     * The ingredient category a `replace` choice swaps (`swap_category_id`).
     * Required for `replace`, absent otherwise.
     * @nullable
     */
  category_id?: string | null;
  effect: StockEffect;
}
