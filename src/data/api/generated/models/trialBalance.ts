/* eslint-disable */
// @ts-nocheck
import type { TrialBalanceRow } from './trialBalanceRow';
import type { TrialBalanceTotals } from './trialBalanceTotals';

/**
 * `GET .../reports/trial-balance`.
 */
export interface TrialBalance {
  /**
     * The location filter.
     * @nullable
     */
  branch_id?: string | null;
  /** First day. */
  from: string;
  /**
     * The day the books are posted through.
     * @nullable
     */
  posted_through?: string | null;
  /** One row per account with activity or a balance. */
  rows: TrialBalanceRow[];
  /** Last day. */
  to: string;
  /** The column totals. */
  totals: TrialBalanceTotals;
}
