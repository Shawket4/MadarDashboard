/* eslint-disable */
// @ts-nocheck

/**
 * Billed goods not (fully) received.
 */
export interface BilledNotReceived {
  billed_qty: number;
  doc_id: string;
  item_name: string;
  purchase_order_id: string;
  purchase_order_line_id: string;
  received_qty: number;
  ref: string;
}
