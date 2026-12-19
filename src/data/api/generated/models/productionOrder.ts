/* eslint-disable */
// @ts-nocheck
import type { ProductionOrderInput } from './productionOrderInput';
import type { ProductionOrderStatus } from './productionOrderStatus';
import type { ProductionStamp } from './productionStamp';

export interface ProductionOrder {
  bom_id: string;
  bom_output_qty: number;
  bom_version: number;
  branch_id: string;
  branch_name: string;
  cancelled?: ProductionStamp | null;
  completed?: ProductionStamp | null;
  /** @nullable */
  consumed_cost?: number | null;
  cost_missing: boolean;
  created: ProductionStamp;
  /** @nullable */
  due_date?: string | null;
  /**
     * `made_on + shelf_life_days`.
     * @nullable
     */
  expires_on?: string | null;
  /** @nullable */
  extra_cost?: number | null;
  extra_cost_per_batch: number;
  /** @nullable */
  good_qty?: number | null;
  id: string;
  /** Empty in lists. */
  inputs: ProductionOrderInput[];
  /** @nullable */
  made_on?: string | null;
  /** @nullable */
  note?: string | null;
  number: number;
  org_id: string;
  output_item_id: string;
  output_name: string;
  /**
     * Open orders: Σ expected × current cost + extra × planned ÷ output;
     * frozen once done.
     * @nullable
     */
  planned_batch_cost?: number | null;
  planned_qty: number;
  /** `PR-14`. */
  reference: string;
  /** @nullable */
  scrap_qty?: number | null;
  /**
     * scrap ÷ (good + scrap).
     * @nullable
     */
  scrap_rate?: number | null;
  /**
     * The order this one was opened for after a short completion.
     * @nullable
     */
  shortfall_of?: string | null;
  started?: ProductionStamp | null;
  status: ProductionOrderStatus;
  /** @nullable */
  total_cost?: number | null;
  unit: string;
  /** @nullable */
  unit_cost?: number | null;
  /** @nullable */
  void_note?: string | null;
  /**
     * Completed + 24 h (done orders only).
     * @nullable
     */
  void_until?: string | null;
  voided?: ProductionStamp | null;
  /**
     * good ÷ planned.
     * @nullable
     */
  yield_ratio?: number | null;
}
