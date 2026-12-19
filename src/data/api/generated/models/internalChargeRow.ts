/* eslint-disable */
// @ts-nocheck

/**
 * One source → destination pair of `cost_plus` transfers.
 */
export interface InternalChargeRow {
  /** Piastres at the transfer price. */
  charge: number;
  destination_branch_id: string;
  destination_branch_name: string;
  lines: number;
  /** `charge − value_at_cost`. */
  margin: number;
  source_branch_id: string;
  source_branch_name: string;
  /** Piastres at cost. */
  value_at_cost: number;
}
