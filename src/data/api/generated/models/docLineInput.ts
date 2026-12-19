/* eslint-disable */
// @ts-nocheck

/**
 * A document line in a request. `line_subtotal` (piastres excluding VAT) is the truth; `unit_price` is used only without it (subtotal = round half away of quantity times price).
 */
export interface DocLineInput {
  /** @nullable */
  description?: string | null;
  /** @nullable */
  expense_category?: string | null;
  /** @nullable */
  goods_receipt_line_id?: string | null;
  /** @nullable */
  line_subtotal?: number | null;
  /** @nullable */
  org_ingredient_id?: string | null;
  /** @nullable */
  purchase_order_line_id?: string | null;
  /** @nullable */
  purchase_unit?: string | null;
  /** Default 1. */
  quantity?: number;
  /** @nullable */
  unit_price?: number | null;
  /**
     * Overrides the rate.
     * @nullable
     */
  vat?: number | null;
  /**
     * Default 0.
     * @nullable
     */
  vat_rate_bp?: number | null;
}
