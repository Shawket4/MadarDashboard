/* eslint-disable */
// @ts-nocheck
import type { BsRow } from './bsRow';

/**
 * `GET .../reports/balance-sheet`.
 */
export interface BalanceSheet {
  /** The day it is as of. */
  as_of: string;
  /** Asset rows. */
  assets: BsRow[];
  /** Assets = liabilities + equity (always true unless a bug). */
  balanced: boolean;
  /**
     * The location filter.
     * @nullable
     */
  branch_id?: string | null;
  /** Profit of the current fiscal year to `as_of`. */
  current_year_earnings: number;
  /** Equity rows, ending with the two earnings lines. */
  equity: BsRow[];
  /** Liability rows. */
  liabilities: BsRow[];
  /**
     * The day the books are posted through.
     * @nullable
     */
  posted_through?: string | null;
  /** Profit before the fiscal year (never closed to retained earnings). */
  prior_years_earnings: number;
  /** Σ assets. */
  total_assets: number;
  /** Σ equity including both earnings lines. */
  total_equity: number;
  /** Σ liabilities. */
  total_liabilities: number;
  /** Liabilities plus equity. */
  total_liabilities_and_equity: number;
}
