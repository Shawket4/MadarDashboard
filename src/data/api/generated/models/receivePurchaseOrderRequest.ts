/* eslint-disable */
// @ts-nocheck
import type { ReceiveLineInput } from './receiveLineInput';

export interface ReceivePurchaseOrderRequest {
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  /**
     * The supplier's delivery note number.
     * @nullable
     */
  delivery_note_ref?: string | null;
  lines: ReceiveLineInput[];
  /**
     * Why an over-delivery is accepted (required with `accept_over`).
     * @nullable
     */
  over_note?: string | null;
}
