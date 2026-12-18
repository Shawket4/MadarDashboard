/* eslint-disable */
// @ts-nocheck

/**
 * One teller's total for one type: who recorded the pay-out.
 */
export interface PayoutTellerTotal {
  amount: number;
  count: number;
  /** @nullable */
  payout_type?: string | null;
  teller_id: string;
  teller_name: string;
}
