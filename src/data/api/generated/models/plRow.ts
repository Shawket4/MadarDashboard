/* eslint-disable */
// @ts-nocheck
import type { PlBranchAmount } from './plBranchAmount';

/**
 * One account row of a profit-and-loss section.
 */
export interface PlRow {
  /** The account. */
  account_id: string;
  /** The amount (expenses positive, contra-sales negative). */
  amount: number;
  /**
     * The split by location, when asked for.
     * @nullable
     */
  by_branch?: PlBranchAmount[] | null;
  /** Its code. */
  code: string;
  /**
     * The same row in the comparison period.
     * @nullable
     */
  compare_amount?: number | null;
  /** Its name in the caller's language. */
  name: string;
}
