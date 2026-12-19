/* eslint-disable */
// @ts-nocheck
import type { OpenOrder } from './openOrder';

/**
 * One ingredient to reorder at one location, netted against what is already
 * on order or on the way and rounded up to whole packs.
 */
export interface ReorderLine {
  /**
     * The location this line is for (the same as its group's `branch_id`),
     * so a flat list or an export needs no group lookup.
     */
  branch_id: string;
  branch_name: string;
  /**
     * Low on the shelf, but what is on order or on the way already covers it
     * (`suggested_qty` is 0). Only returned with `include_covered=true`.
     */
  covered: boolean;
  /** Base units on the way here in dispatched transfers. */
  in_transit: number;
  ingredient_name: string;
  on_hand: number;
  /**
     * Base units on open purchase orders at this location (drafts and
     * to-approve orders included).
     */
  on_order: number;
  /** The part of `on_order` that sits in DRAFT orders, shown apart. */
  on_order_draft: number;
  /** The open purchase orders behind `on_order`. */
  open_orders: OpenOrder[];
  org_ingredient_id: string;
  /**
     * Base units per pack; set together with `pack_unit`.
     * @nullable
     */
  pack_size?: number | null;
  /**
     * The named pack the item is bought in (for example "case"), if any.
     * @nullable
     */
  pack_unit?: string | null;
  /**
     * The order-up-to level; `null` when only a reorder point is set.
     * @nullable
     */
  par_max?: number | null;
  /** The reorder point (`par_min`) the item is at or below. */
  par_min: number;
  /**
     * `suggested_qty / pack_size` when the item has a pack.
     * @nullable
     */
  suggested_packs?: number | null;
  /**
     * Quantity (in base units) still to order: the shortfall to the
     * order-up-to level after on-order and on-the-way, rounded up to whole
     * packs. 0 when the line is `covered`.
     */
  suggested_qty: number;
  unit: string;
}
