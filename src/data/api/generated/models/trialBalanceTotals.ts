/* eslint-disable */
// @ts-nocheck

/**
 * The trial balance's column totals.
 */
export interface TrialBalanceTotals {
  /** Σ closing credit. */
  closing_credit: number;
  /** Σ closing debit. */
  closing_debit: number;
  /** Σ opening credit. */
  opening_credit: number;
  /** Σ opening debit. */
  opening_debit: number;
  /** Σ period credit. */
  period_credit: number;
  /** Σ period debit. */
  period_debit: number;
}
