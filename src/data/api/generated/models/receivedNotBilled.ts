/* eslint-disable */
// @ts-nocheck

/**
 * Received goods not yet billed.
 */
export interface ReceivedNotBilled {
  branch_name: string;
  item_name: string;
  purchase_order_id: string;
  purchase_order_line_id: string;
  purchase_unit: string;
  qty_to_bill: number;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  supplier_name?: string | null;
  value: number;
}
