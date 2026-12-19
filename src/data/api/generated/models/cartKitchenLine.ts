/* eslint-disable */
// @ts-nocheck

/**
 * One line of a sent cart, as the kitchen reads it. Display only: no price.
 */
export interface CartKitchenLine {
  /**
     * Routes the line to its station; `None` for a line the menu no longer has.
     * @nullable
     */
  menu_item_id?: string | null;
  modifiers?: string[];
  name: string;
  /** @nullable */
  notes?: string | null;
  qty: number;
  /** @nullable */
  size_label?: string | null;
}
