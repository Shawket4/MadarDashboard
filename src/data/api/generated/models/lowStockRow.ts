/* eslint-disable */
// @ts-nocheck

export interface LowStockRow {
  branch_id: string;
  branch_name: string;
  /** Base units on the way here in dispatched transfers. */
  in_transit?: number;
  ingredient_name: string;
  on_hand: number;
  /** Base units on open purchase orders at this branch (drafts included). */
  on_order?: number;
  /** The part of `on_order` that sits in DRAFT orders. */
  on_order_draft?: number;
  org_ingredient_id: string;
  /**
     * Order-up-to level; `null` when only a reorder point is set.
     * @nullable
     */
  par_max?: number | null;
  /** Reorder point the item is at or below. */
  par_min: number;
  /**
     * Quantity still to order to bring stock back to par_max (or par_min when
     * no max is set): netted against `on_order` and `in_transit`, rounded up
     * to whole packs. 0 when what is coming already covers it.
     */
  suggested_qty: number;
  /**
     * Default supplier for this ingredient (for one-click "create PO"); may be null.
     * @nullable
     */
  supplier_id?: string | null;
  /** @nullable */
  supplier_name?: string | null;
  unit: string;
}
