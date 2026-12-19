/* eslint-disable */
// @ts-nocheck
import type { PriceSource } from './priceSource';

/**
 * The answer to [`PriceQuery`]. Everything but `source` is absent when it
 * does not apply (`none` carries nothing else).
 */
export interface PriceQuote {
  /** @nullable */
  lead_days?: number | null;
  /** @nullable */
  min_qty?: number | null;
  /**
     * Piastres per purchase unit.
     * @nullable
     */
  price_exact?: number | null;
  /** @nullable */
  price_line_id?: string | null;
  /**
     * Piastres per stock unit.
     * @nullable
     */
  price_per_stock_unit?: number | null;
  /** @nullable */
  purchase_unit?: string | null;
  source: PriceSource;
  /** @nullable */
  supplier_code?: string | null;
  /** @nullable */
  supplier_id?: string | null;
  /** @nullable */
  supplier_name?: string | null;
  /** @nullable */
  units_per_purchase_unit?: number | null;
}
