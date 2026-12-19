/* eslint-disable */
// @ts-nocheck

/**
 * One line of a supplier document.
 */
export interface SupplierDocLine {
  /** @nullable */
  description?: string | null;
  /** @nullable */
  expense_category?: string | null;
  /** @nullable */
  goods_receipt_line_id?: string | null;
  id: string;
  /** @nullable */
  item_name?: string | null;
  line_subtotal: number;
  line_total: number;
  /** @nullable */
  org_ingredient_id?: string | null;
  position: number;
  /** @nullable */
  purchase_order_id?: string | null;
  /** @nullable */
  purchase_order_line_id?: string | null;
  /** @nullable */
  purchase_unit?: string | null;
  quantity: number;
  unit_price_exact: number;
  vat: number;
  vat_rate_bp: number;
}
