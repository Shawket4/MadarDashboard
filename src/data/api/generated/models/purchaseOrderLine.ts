/* eslint-disable */
// @ts-nocheck

export interface PurchaseOrderLine {
  id: string;
  ingredient_name: string;
  /**
     * Piastres for the whole line, as on the supplier's invoice. The unit
     * cost is derived from it, never the other way round.
     */
  line_cost: number;
  org_ingredient_id: string;
  /**
     * The price-list line the price came from.
     * @nullable
     */
  price_line_id?: string | null;
  /**
     * `auto` follows the price list, `typed` is the person's own price.
     * @nullable
     */
  price_source?: string | null;
  purchase_order_id: string;
  purchase_unit: string;
  quantity_ordered: number;
  quantity_received: number;
  /** Purchase units sent back to the supplier from this line. */
  quantity_returned?: number;
  /** Purchase units a return for replacement still owes (the order stays open for them). */
  quantity_to_replace?: number;
  /** Ingredient's base stock unit. */
  unit: string;
  /**
     * Piastres per PURCHASE unit, rounded to whole piastres (older readers;
     * the truth is `line_cost`, the precise figure `unit_cost_exact`).
     */
  unit_cost: number;
  /** Piastres per PURCHASE unit, exact: `line_cost / quantity_ordered`. */
  unit_cost_exact: number;
  units_per_purchase_unit: number;
}
