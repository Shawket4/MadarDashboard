/* eslint-disable */
// @ts-nocheck

/**
 * The active BOM at a glance.
 */
export interface BomSummary {
  /** @nullable */
  batch_cost?: number | null;
  cost_missing: boolean;
  extra_cost_per_batch: number;
  id: string;
  /** @nullable */
  ingredients_cost?: number | null;
  output_qty: number;
  version: number;
}
