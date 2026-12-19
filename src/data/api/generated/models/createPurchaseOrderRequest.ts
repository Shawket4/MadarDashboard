/* eslint-disable */
// @ts-nocheck
import type { POLineInput } from './pOLineInput';

export interface CreatePurchaseOrderRequest {
  /**
     * Another order this one is a competing quote for: both join one group,
     * and confirming one cancels the other drafts. Needs Suppliers and payables.
     * @nullable
     */
  alternative_of?: string | null;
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
  /**
     * Needs Suppliers and payables.
     * @nullable
     */
  payment_term_id?: string | null;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  supplier_id?: string | null;
  /**
     * The supplier's own reference. Needs Suppliers and payables.
     * @nullable
     */
  supplier_ref?: string | null;
}
