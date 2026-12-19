/* eslint-disable */
// @ts-nocheck
import type { MatchWarning } from './matchWarning';

/**
 * The three-way match of one bill line.
 */
export interface DocMatchLine {
  bill_line_total: number;
  bill_unit_price: number;
  /** All non-cancelled documents including this one, net of debit notes. */
  billed_qty: number;
  doc_line_id: string;
  item_name: string;
  ordered_qty: number;
  po_line_total: number;
  po_unit_price: number;
  purchase_order_id: string;
  purchase_order_line_id: string;
  purchase_unit: string;
  /** @nullable */
  receipt_line_total?: number | null;
  /** @nullable */
  receipt_unit_price?: number | null;
  received_qty: number;
  returned_qty: number;
  to_bill_qty: number;
  warnings: MatchWarning[];
}
