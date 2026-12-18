/* eslint-disable */
// @ts-nocheck

/**
 * One ingredient line a sale of the choice would deduct, for the first drink
 * it is on.
 */
export interface StockSampleLine {
  ingredient_id: string;
  ingredient_name: string;
  item_id: string;
  item_name: string;
  quantity: number;
  /** @nullable */
  size_label?: string | null;
  unit: string;
}
