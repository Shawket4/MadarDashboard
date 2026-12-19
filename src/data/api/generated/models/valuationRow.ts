/* eslint-disable */
// @ts-nocheck

export interface ValuationRow {
  /**
     * Some location holding the item has no known cost: `value` counts only
     * the others (Release D: a made product is costed per location, so one
     * costless location no longer blanks the org's figure). Older servers omit it.
     */
  cost_missing?: boolean;
  /**
     * Piastres per unit; `null` ⟺ unknown.
     * @nullable
     */
  cost_per_unit?: number | null;
  ingredient_name: string;
  on_hand: number;
  org_ingredient_id: string;
  unit: string;
  /**
     * on_hand × cost_per_unit in piastres, summed over the locations whose
     * cost is known; `null` when no location's cost is known.
     * @nullable
     */
  value?: number | null;
}
