/* eslint-disable */
// @ts-nocheck

/**
 * What the till gets back when it accepts: who to attach to the sale.
 */
export interface TapAnswer {
  customer_id: string;
  /** `accepted` or `ignored`. */
  status: string;
  tap_id: string;
}
