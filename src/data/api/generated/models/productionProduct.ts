/* eslint-disable */
// @ts-nocheck
import type { BomSummary } from './bomSummary';

/**
 * A producible item (or a candidate for one).
 */
export interface ProductionProduct {
  active_bom?: BomSummary | null;
  /** @nullable */
  category_name?: string | null;
  is_producible: boolean;
  name: string;
  org_ingredient_id: string;
  /** @nullable */
  shelf_life_days?: number | null;
  unit: string;
  versions: number;
}
