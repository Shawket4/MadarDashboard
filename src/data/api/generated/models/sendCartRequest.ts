/* eslint-disable */
// @ts-nocheck
import type { CartKitchenLine } from './cartKitchenLine';

/**
 * `POST /kitchen/cart-sends` (and the `send_cart_to_kitchen` replay op's
 * `request`): a counter cart sent to the kitchen before it is paid. The
 * kitchen ticket is keyed by `cart_key`, the key the till will sell the order
 * under: its id is [`derive_kitchen_ticket_id`]`(cart_key)` and the line at
 * `index` is [`derive_kitchen_item_id`]. Sending the same cart again updates
 * that ticket; the sale takes it over. Gated by `orders.create` at the
 * branch: whoever may sell the order may send it ahead.
 */
export interface SendCartRequest {
  branch_id: string;
  cart_key: string;
  /**
     * The order number the board calls out, when the till has one yet.
     * @nullable
     */
  kitchen_ref?: string | null;
  lines: CartKitchenLine[];
  /**
     * When the till sent it (RFC 3339, on the server's clock), so a send that
     * waited in a queue is aged from then, as a replayed sale is from when it
     * was sold; one too old to be work any more is history and does nothing.
     * `None` reads as now.
     * @nullable
     */
  sent_at?: string | null;
}
