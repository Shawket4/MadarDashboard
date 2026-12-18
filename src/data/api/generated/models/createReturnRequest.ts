/* eslint-disable */
// @ts-nocheck
import type { ReturnLineInput } from './returnLineInput';

export interface CreateReturnRequest {
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  lines: ReturnLineInput[];
  /** @nullable */
  note?: string | null;
  /** @nullable */
  purchase_order_id?: string | null;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  supplier_id?: string | null;
}
