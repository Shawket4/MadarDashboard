/* eslint-disable */
// @ts-nocheck
import type { DispatchTransferLine } from './dispatchTransferLine';

/**
 * `POST /inventory/transfers/{id}/dispatch`. The body is optional; without
 * it every line leaves as planned.
 */
export interface DispatchTransferRequest {
  /** @nullable */
  expected_at?: string | null;
  /**
     * What really leaves, per line. `None` = all as planned.
     * @nullable
     */
  lines?: DispatchTransferLine[] | null;
  /** @nullable */
  note?: string | null;
}
