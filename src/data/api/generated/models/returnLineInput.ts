/* eslint-disable */
// @ts-nocheck

export interface ReturnLineInput {
  org_ingredient_id: string;
  /** Base stock units to return (must be ≤ on hand). */
  quantity: number;
  /**
     * The delivery line being returned (D2, needs Suppliers and payables).
     * Caps the quantity at what it still holds and costs it at its own cost.
     * @nullable
     */
  receipt_line_id?: string | null;
  /**
     * Piastres per base stock unit; defaults to the branch's actual cost.
     * @nullable
     */
  unit_cost?: number | null;
}
