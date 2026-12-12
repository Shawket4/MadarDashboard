/* eslint-disable */
// @ts-nocheck

/**
 * Who a PIN belongs to, asked by a till for a manager's approval.
 *
 * With `capability` it is the approval itself (sweep 2026-12-11, AUTH-8): the
 * server checks the PIN AND that its holder may approve this act at this
 * branch, and answers with a token bound to the act. Without it the answer is
 * exactly the old one (identify only). Every field after `branch_id` is
 * additive.
 */
export interface ApproverRequest {
  /**
     * What it is for: `order:<id>`, `ticket:<id>`, `line:<item_id>`,
     * `till:<id>` or `flags:<branch>`; absent when the till does not know yet
     * (a sale not rung, a waste).
     * @nullable
     */
  act?: string | null;
  /** @nullable */
  age_minutes?: number | null;
  /**
     * The act's figures as the till framed them; the server judges the act it
     * is spent on by its own, never more than these.
     * @nullable
     */
  amount_minor?: number | null;
  /** The till's branch. The organization is derived from it. */
  branch_id: string;
  /**
     * The act to approve, e.g. `orders.void`. Absent: identify only.
     * @nullable
     */
  capability?: string | null;
  /** @nullable */
  own?: boolean | null;
  /** @nullable */
  percent_bps?: number | null;
  /** The PIN the approver typed. */
  pin: string;
  /**
     * Who the approval is FOR (the person doing the act). Default: the caller.
     * @nullable
     */
  subject_user_id?: string | null;
  /** @nullable */
  value_minor?: number | null;
}
