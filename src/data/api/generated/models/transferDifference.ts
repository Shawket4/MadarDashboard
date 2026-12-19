/* eslint-disable */
// @ts-nocheck
import type { ChargedTo } from './chargedTo';
import type { DifferenceResolution } from './differenceResolution';
import type { DifferenceState } from './differenceState';
import type { TransferStamp } from './transferStamp';

/**
 * A line of a closed transfer whose received quantity differs from what was
 * sent, waiting for (or past) a review.
 */
export interface TransferDifference {
  charged_to?: ChargedTo | null;
  /** When the transfer was closed. */
  closed_at: string;
  /**
     * Who closed the transfer (the early close, else the final receive).
     * @nullable
     */
  closed_by_name?: string | null;
  destination_branch_id: string;
  destination_branch_name: string;
  /** received − sent; negative = short. */
  difference: number;
  /** @nullable */
  follow_up_reference?: string | null;
  /**
     * The draft a `resend` made.
     * @nullable
     */
  follow_up_transfer_id?: string | null;
  id: string;
  ingredient_name: string;
  line_id: string;
  /** @nullable */
  note?: string | null;
  org_ingredient_id: string;
  qty_received: number;
  qty_sent: number;
  reference: string;
  resolution?: DifferenceResolution | null;
  resolved?: TransferStamp | null;
  source_branch_id: string;
  source_branch_name: string;
  state: DifferenceState;
  transfer_id: string;
  unit: string;
  /** @nullable */
  unit_cost?: number | null;
  /**
     * `difference × unit_cost`, piastres; `None` when the cost is unknown.
     * @nullable
     */
  value?: number | null;
}
