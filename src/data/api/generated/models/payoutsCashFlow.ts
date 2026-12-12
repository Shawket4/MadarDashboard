/* eslint-disable */
// @ts-nocheck

/**
 * Where the drawers' cash went, over the same tills. The pay-outs split by
 * type is `totals`. Opening floats are left out: a float carried from one
 * drawer to the next would count once per till.
 */
export interface PayoutsCashFlow {
  /** Corrections that name no pay-in, pay-out or drop. Signed. */
  cash_adjustments: number;
  /**
     * `net_cash_payment + pay_ins − pay_outs − safe_drops + cash_adjustments`:
     * what stayed in the drawers.
     */
  left_in_drawers: number;
  /**
     * Cash taken at the counter: cash payments and cash tips on tendered
     * sales, less cash refunds from these drawers (the Tills report's
     * `net_cash_payment`).
     */
  net_cash_payment: number;
  /** Cash put in that is not a sale, net of corrections. */
  pay_ins: number;
  /** Cash paid out (every type), net of corrections. Positive. */
  pay_outs: number;
  /** Cash moved to the safe, net of corrections. Positive. */
  safe_drops: number;
  /** The tills these figures cover. */
  tills: number;
}
