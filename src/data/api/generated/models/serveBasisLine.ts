/* eslint-disable */
// @ts-nocheck

/**
 * One line of `orders.serve_basis`.
 */
export interface ServeBasisLine {
  /**
     * The line's stored row (a combo: its header).
     * @nullable
     */
  item?: string | null;
  /**
     * What names the line in a pick: a counter sale's position in its lines
     * (`"0"`, `"1"`, …), a dine-in bill's line id (`open_ticket_items.id`).
     */
  key: string;
  quantity: number;
  /**
     * The order-flow unit whose handover names this line's people.
     * @nullable
     */
  unit?: string | null;
  /** What the line adds to the subtotal (comps, rewards and deals out). */
  value: number;
}
