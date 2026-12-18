/* eslint-disable */
// @ts-nocheck

/**
 * One period of the trend, for one type.
 */
export interface PayoutTrendPoint {
  amount: number;
  count: number;
  /** @nullable */
  payout_type?: string | null;
  /**
     * The period's first business date (a Saturday for `week`, the 1st for
     * `month`).
     */
  period_start: string;
}
