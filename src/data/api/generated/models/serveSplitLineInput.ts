/* eslint-disable */
// @ts-nocheck
import type { ServedByInput } from './servedByInput';

/**
 * One line of the sale and the people who served its units.
 */
export interface ServeSplitLineInput {
  /**
     * The line's position: in `items` on `POST /orders`, in the order's
     * `cart.lines` on a delivery finalize (a combo: its header line).
     * @minimum 0
     * @nullable
     */
  item_index?: number | null;
  /** Who served it. The units add up to the line's quantity. */
  served_by?: ServedByInput[];
  /**
     * `open_ticket_items.id`: how a ticket settle names the line (the till
     * cannot see the order its rounds flatten into).
     * @nullable
     */
  ticket_line_id?: string | null;
}
