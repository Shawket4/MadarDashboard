/* eslint-disable */
// @ts-nocheck

/**
 * One BOM line as sent.
 */
export interface BomLineInput {
  org_ingredient_id: string;
  quantity: number;
  /** Any unit of the item's family; normalised and yield-grossed server-side. */
  unit: string;
}
