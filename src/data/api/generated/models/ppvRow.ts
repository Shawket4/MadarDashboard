/* eslint-disable */
// @ts-nocheck

/**
 * Purchase price variance of one billed line.
 */
export interface PpvRow {
  bill_unit_price: number;
  doc_date: string;
  doc_id: string;
  item_name: string;
  po_unit_price: number;
  purchase_order_line_id: string;
  purchase_unit: string;
  quantity: number;
  /** @nullable */
  receipt_unit_price?: number | null;
  ref: string;
  supplier_name: string;
  /** Bill subtotal minus quantity times the receipt price, else the PO price. */
  variance: number;
}
