/* eslint-disable */
// @ts-nocheck
import type { ProductionBomLine } from './productionBomLine';
import type { ProductionStamp } from './productionStamp';

export interface ProductionBom {
  /** @nullable */
  batch_cost?: number | null;
  cost_missing: boolean;
  created: ProductionStamp;
  extra_cost_per_batch: number;
  id: string;
  /** @nullable */
  ingredients_cost?: number | null;
  is_active: boolean;
  lines: ProductionBomLine[];
  /** @nullable */
  note?: string | null;
  org_id: string;
  output_item_id: string;
  output_name: string;
  output_qty: number;
  /** @nullable */
  shelf_life_days?: number | null;
  unit: string;
  version: number;
}
