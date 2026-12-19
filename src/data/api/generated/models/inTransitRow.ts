/* eslint-disable */
// @ts-nocheck

/**
 * One line still on the way, in `GET /inventory/orgs/{org_id}/in-transit`.
 */
export interface InTransitRow {
  age_minutes: number;
  destination_branch_id: string;
  destination_branch_name: string;
  dispatched_at: string;
  /** @nullable */
  expected_at?: string | null;
  ingredient_name: string;
  line_id: string;
  org_ingredient_id: string;
  /** Older than the org's overdue hours, or past `expected_at`. */
  overdue: boolean;
  /** Sent − received so far, 0 or more. */
  qty_open: number;
  qty_received: number;
  qty_sent: number;
  reference: string;
  source_branch_id: string;
  source_branch_name: string;
  transfer_id: string;
  unit: string;
  /** @nullable */
  unit_cost?: number | null;
  /**
     * `qty_open × unit_cost`, piastres; `None` when the cost is unknown.
     * @nullable
     */
  value?: number | null;
}
