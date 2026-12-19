/* eslint-disable */
// @ts-nocheck
import type { PlBranch } from './plBranch';
import type { PlSection } from './plSection';

/**
 * `GET .../reports/profit-loss`.
 */
export interface ProfitLoss {
  /**
     * The location filter.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * The locations of the split, when asked for.
     * @nullable
     */
  branches?: PlBranch[] | null;
  /**
     * First day of the comparison period.
     * @nullable
     */
  compare_from?: string | null;
  /**
     * Comparison gross profit.
     * @nullable
     */
  compare_gross_profit?: number | null;
  /**
     * Comparison net profit.
     * @nullable
     */
  compare_net_profit?: number | null;
  /**
     * Comparison net sales.
     * @nullable
     */
  compare_net_sales?: number | null;
  /**
     * Comparison operating profit.
     * @nullable
     */
  compare_operating_profit?: number | null;
  /**
     * Last day of the comparison period.
     * @nullable
     */
  compare_to?: string | null;
  /** First day. */
  from: string;
  /** Net sales less cost of sales. */
  gross_profit: number;
  /** Operating profit plus other income less other expenses. */
  net_profit: number;
  /** Revenue total. */
  net_sales: number;
  /** Gross profit less operating expenses. */
  operating_profit: number;
  /**
     * The day the books are posted through.
     * @nullable
     */
  posted_through?: string | null;
  /** The five sections in order. */
  sections: PlSection[];
  /** Last day. */
  to: string;
}
