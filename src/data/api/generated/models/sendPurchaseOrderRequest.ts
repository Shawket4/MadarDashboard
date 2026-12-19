/* eslint-disable */
// @ts-nocheck
import type { SendChannel } from './sendChannel';

/**
 * `POST /purchasing/orders/{id}/send`.
 */
export interface SendPurchaseOrderRequest {
  channel?: SendChannel | null;
}
