/* eslint-disable */
// @ts-nocheck
import type { GoodsReceiptLine } from './goodsReceiptLine';

export interface GoodsReceipt {
  branch_id: string;
  /**
     * The supplier's delivery note number (D2).
     * @nullable
     */
  delivery_note_ref?: string | null;
  /**
     * A return only: true = credit note due, false = replacement goods (D2).
     * @nullable
     */
  for_credit?: boolean | null;
  id: string;
  /** true ⟹ a return to supplier (negative stock effect). */
  is_return: boolean;
  lines: GoodsReceiptLine[];
  /** @nullable */
  note?: string | null;
  /**
     * A delivery above the ordered quantity: why it was accepted (D2).
     * @nullable
     */
  over_note?: string | null;
  /**
     * The purchase order's own reference (D2).
     * @nullable
     */
  po_reference?: string | null;
  /** @nullable */
  purchase_order_id?: string | null;
  /**
     * A return only: why the goods went back (D2).
     * @nullable
     */
  reason?: string | null;
  received_at: string;
  received_by: string;
  /** @nullable */
  received_by_name?: string | null;
  /** @nullable */
  reference?: string | null;
  /**
     * A return only: when the delivery it sends back was received (the
     * earliest, when it spans several) (D2).
     * @nullable
     */
  returned_from_received_at?: string | null;
  /** @nullable */
  supplier_id?: string | null;
  /** @nullable */
  supplier_name?: string | null;
}
