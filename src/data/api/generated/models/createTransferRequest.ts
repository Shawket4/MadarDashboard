/* eslint-disable */
// @ts-nocheck
import type { TransferLineInput } from './transferLineInput';

/**
 * `POST /inventory/transfers`. With `request: true` the DESTINATION asks
 * (status `requested`); otherwise the SOURCE starts a `draft`.
 *
 * madar-inventory's `CreateTransferRequest` (same name, same fields on the
 * wire) plus the server-only client key (sweep T4), kept here so the shared
 * crate does not change.
 */
export interface CreateTransferRequest {
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  destination_branch_id: string;
  /**
     * When the goods are expected to arrive (optional).
     * @nullable
     */
  expected_at?: string | null;
  /** At least one; each ingredient once. */
  lines: TransferLineInput[];
  /** @nullable */
  note?: string | null;
  /**
     * The SOURCE offers stock the destination has not asked for (status
     * `requested`, accepted by the destination). Not together with `request`.
     */
  propose?: boolean;
  request?: boolean;
  source_branch_id: string;
}
