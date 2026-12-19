/* eslint-disable */
// @ts-nocheck

/**
 * `POST /purchasing/orders/{id}/cancel`'s optional body.
 */
export interface CancelPurchaseOrderRequest {
  /**
     * Why it was cancelled.
     * @nullable
     */
  note?: string | null;
}
