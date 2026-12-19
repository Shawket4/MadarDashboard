/* eslint-disable */
// @ts-nocheck
import type { ProductionVarianceRow } from './productionVarianceRow';
import type { ProductionWarning } from './productionWarning';

/**
 * What completing would do; writes nothing.
 */
export interface ProductionPreview {
  /** @nullable */
  consumed_cost?: number | null;
  cost_missing: boolean;
  extra_cost: number;
  good_qty: number;
  inputs: ProductionVarianceRow[];
  planned_qty: number;
  /**
     * Planned batch cost ÷ planned.
     * @nullable
     */
  planned_unit_cost?: number | null;
  scrap_qty: number;
  scrap_rate: number;
  /** `max(0, planned − good − scrap)`. */
  shortfall_qty: number;
  /** @nullable */
  total_cost?: number | null;
  /** @nullable */
  unit_cost?: number | null;
  warnings: ProductionWarning[];
  yield_ratio: number;
}
