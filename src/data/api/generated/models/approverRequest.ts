/* eslint-disable */
// @ts-nocheck

/**
 * Who a PIN belongs to, asked by a till for a manager's approval.
 */
export interface ApproverRequest {
  /** The till's branch. The organization is derived from it. */
  branch_id: string;
  /** The PIN the approver typed. */
  pin: string;
}
