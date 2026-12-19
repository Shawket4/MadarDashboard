/* eslint-disable */
// @ts-nocheck

/**
 * One input in a preview: what the BOM expects against what is used.
 */
export interface ProductionVarianceRow {
  actual_qty: number;
  /** BOM × (good + scrap) ÷ output. */
  expected_qty: number;
  name: string;
  on_hand: number;
  org_ingredient_id: string;
  short: number;
  unit: string;
  /** @nullable */
  unit_cost?: number | null;
  /** actual − expected. */
  variance: number;
  /** @nullable */
  variance_value?: number | null;
}
