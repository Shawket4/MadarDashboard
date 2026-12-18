/* eslint-disable */
// @ts-nocheck

/**
 * One pay-out type's total. `payout_type: null` = Unspecified.
 */
export interface PayoutTypeTotal {
  /** Positive: the cash that left, net of corrections. */
  amount: number;
  /** Pay-outs not corrected. */
  count: number;
  /** @nullable */
  payout_type?: string | null;
}
