/* eslint-disable */
// @ts-nocheck

export interface GoodsReceiptLine {
  id: string;
  ingredient_name: string;
  /**
     * Piastres this delivery cost (negative for a return); null when unknown.
     * @nullable
     */
  line_cost?: number | null;
  org_ingredient_id: string;
  /** @nullable */
  purchase_order_line_id?: string | null;
  /** Base stock units received (+) or returned (−). */
  quantity: number;
  /**
     * A delivery line: base stock units already returned against it, so the
     * return dialog can cap what is left (D2). 0 for a return line.
     */
  returned_qty: number;
  /**
     * A return line: the receipt line it sends back (D2).
     * @nullable
     */
  returns_line_id?: string | null;
  /**
     * Piastres per base stock unit (actual), rounded to whole piastres.
     * @nullable
     */
  unit_cost?: number | null;
  /**
     * Piastres per base stock unit at full precision.
     * @nullable
     */
  unit_cost_exact?: number | null;
}
