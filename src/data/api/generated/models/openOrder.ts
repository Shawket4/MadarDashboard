/* eslint-disable */
// @ts-nocheck

/**
 * One open purchase order that still owes an ingredient to a location.
 */
export interface OpenOrder {
  id: string;
  /** Base units this order still owes for the ingredient. */
  quantity: number;
  /**
     * The order's reference, when it has one.
     * @nullable
     */
  reference?: string | null;
  /** `draft`, `to_approve`, `ordered` or `partially_received`. */
  status: string;
  /** @nullable */
  supplier_name?: string | null;
}
