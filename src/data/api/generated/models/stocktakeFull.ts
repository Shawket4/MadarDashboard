/* eslint-disable */
// @ts-nocheck
import type { Stocktake } from './stocktake';
import type { StocktakeItem } from './stocktakeItem';

export type StocktakeFull = Stocktake & {
  items: StocktakeItem[];
  /**
     * Org tolerance: a row counted SHORT of book stock by at least this
     * percent is flagged and requires a `variance_reason` before the count
     * can be finalized. A row counted above book stock is flagged only at
     * double the book or more, whatever this is.
     */
  variance_threshold_pct: number;
};
