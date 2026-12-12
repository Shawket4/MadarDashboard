/* eslint-disable */
// @ts-nocheck

/**
 * Stock purchases by the inventory item they name. `item_id: null` = no item
 * named.
 */
export interface PayoutItemTotal {
  amount: number;
  count: number;
  /** @nullable */
  item_id?: string | null;
  /** @nullable */
  item_name?: string | null;
}
