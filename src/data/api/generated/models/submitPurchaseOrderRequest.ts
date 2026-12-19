/* eslint-disable */
// @ts-nocheck

/**
 * `POST /purchasing/orders/{id}/submit`'s optional body.
 */
export interface SubmitPurchaseOrderRequest {
  /**
     * Why the group's other draft alternatives are cancelled on confirming.
     * @nullable
     */
  cancel_alternatives_note?: string | null;
}
