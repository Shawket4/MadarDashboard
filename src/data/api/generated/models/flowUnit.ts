/* eslint-disable */
// @ts-nocheck

/**
 * One thing a customer waits for, in the flow's words.
 */
export interface FlowUnit {
  branch_id: string;
  /** @nullable */
  customer_name?: string | null;
  /** @nullable */
  delivery_order_id?: string | null;
  /** @nullable */
  done_at?: string | null;
  /** @nullable */
  done_by?: string | null;
  /** @nullable */
  done_by_name?: string | null;
  /**
     * The unit's id (derived from the till's key). For an online order: the
     * delivery order's id.
     */
  id: string;
  /**
     * `counter` (a counter sale), `round` (one fired round of a dine-in bill)
     * or `online` (a pickup or delivery order, read from its own steps).
     */
  kind: string;
  /**
     * Waiting longer than the branch's threshold (madar-flow's `late` rule),
     * as of the answer's time.
     */
  late: boolean;
  /** An online order that has left for delivery (shown as ready). */
  on_the_way: boolean;
  /** @nullable */
  open_ticket_id?: string | null;
  /** @nullable */
  order_id?: string | null;
  /** @nullable */
  order_number?: number | null;
  /** @nullable */
  order_ref?: string | null;
  /** @nullable */
  ready_at?: string | null;
  /** @nullable */
  round_id?: string | null;
  /** @nullable */
  round_number?: number | null;
  started_at: string;
  /** `preparing`, `ready`, `handed_over`, `closed_at_till_close`, `cancelled`. */
  step: string;
  /** @nullable */
  table_label?: string | null;
  /**
     * The receipt's tracking token; also what groups the rounds of one bill
     * ("close all" names it). Absent for an online order.
     * @nullable
     */
  track_token?: string | null;
  updated_at: string;
}
