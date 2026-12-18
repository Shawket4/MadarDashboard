/* eslint-disable */
// @ts-nocheck

export interface CreateWasteRequest {
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  /** @nullable */
  note?: string | null;
  org_ingredient_id: string;
  quantity: number;
  /**
     * expired | spoiled | damaged | overproduction | order_cancelled | theft | other
     * (`order_cancelled` is normally auto-logged by void/cancel, not entered here)
     */
  reason: string;
}
