/* eslint-disable */
// @ts-nocheck

/**
 * One branch's total for one type.
 */
export interface PayoutBranchTotal {
  amount: number;
  branch_id: string;
  branch_name: string;
  count: number;
  /** @nullable */
  payout_type?: string | null;
}
