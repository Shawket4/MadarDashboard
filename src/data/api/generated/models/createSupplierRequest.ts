/* eslint-disable */
// @ts-nocheck

export interface CreateSupplierRequest {
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  /** @nullable */
  contact_name?: string | null;
  /** @nullable */
  email?: string | null;
  name: string;
  /** @nullable */
  phone?: string | null;
}
