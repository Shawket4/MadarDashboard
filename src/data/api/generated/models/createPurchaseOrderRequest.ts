/* eslint-disable */
// @ts-nocheck
import type { POLineInput } from './pOLineInput';

export interface CreatePurchaseOrderRequest {
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  /** @nullable */
  expected_at?: string | null;
  lines: POLineInput[];
  /** @nullable */
  note?: string | null;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  supplier_id?: string | null;
}
