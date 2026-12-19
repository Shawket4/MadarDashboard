/* eslint-disable */
// @ts-nocheck
import type { BomLineInput } from './bomLineInput';

/**
 * `POST /production/orgs/{org_id}/boms` (version 1, active).
 */
export interface CreateBomRequest {
  /** @nullable */
  client_ref?: string | null;
  /**
     * Piastres per batch; absent = 0.
     * @nullable
     */
  extra_cost_per_batch?: number | null;
  lines: BomLineInput[];
  /** @nullable */
  note?: string | null;
  output_item_id: string;
  output_qty: number;
  /**
     * `null` clears the item's shelf life; absent leaves it.
     * @nullable
     */
  shelf_life_days?: number | null;
}
