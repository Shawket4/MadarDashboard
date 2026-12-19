/* eslint-disable */
// @ts-nocheck

/**
 * An input quantity set by hand. An id not on the order adds it
 * (`from_bom = false`); 0 on an added one removes it.
 */
export interface ProductionInputEdit {
  actual_qty: number;
  org_ingredient_id: string;
}
