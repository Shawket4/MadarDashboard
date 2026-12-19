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
  /**
     * D2: true = the supplier owes a credit (a debit note is drafted), false
     * = a replacement is owed. Default true when lines name receipt lines.
     * @nullable
     */
  for_credit?: boolean | null;
  lines: ReturnLineInput[];
  /** @nullable */
  note?: string | null;
  /** @nullable */
  purchase_order_id?: string | null;
  /**
     * D2: why the goods went back.
     * @nullable
     */
  reason?: string | null;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  supplier_id?: string | null;
}
