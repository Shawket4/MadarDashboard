/* eslint-disable */
// @ts-nocheck

export interface ProductionOrderInput {
  actual_qty: number;
  /**
     * The BOM line per batch, frozen on the order; `None` on an added input.
     * @nullable
     */
  bom_qty?: number | null;
  expected_qty: number;
  from_bom: boolean;
  id: string;
  name: string;
  /**
     * At the location, while the order is open.
     * @nullable
     */
  on_hand?: number | null;
  org_ingredient_id: string;
  /**
     * `max(0, actual − on_hand)`, while open.
     * @nullable
     */
  short?: number | null;
  unit: string;
  /**
     * Current while open; frozen once done.
     * @nullable
     */
  unit_cost?: number | null;
  /**
     * `actual × unit_cost`, piastres.
     * @nullable
     */
  value?: number | null;
}
