/* eslint-disable */
// @ts-nocheck
import type { ReceiveTransferLine } from './receiveTransferLine';

/**
 * `POST /inventory/transfers/{id}/receive`: every line, once; closes it.
 * That holds while partial receipts are off. With them on, `lines` may be a
 * subset (a missing line is 0 now) and `qty_received` is what arrived NOW;
 * the line's running sum is checked.
 */
export interface ReceiveTransferRequest {
  /**
     * The client's id for this receipt, so a retry is not counted twice.
     * @nullable
     */
  client_ref?: string | null;
  /**
     * `None` = `true` = today: this receipt closes the transfer. `false`
     * leaves it open for another receipt (needs partial receipts on).
     * @nullable
     */
  close?: boolean | null;
  lines: ReceiveTransferLine[];
  /** @nullable */
  note?: string | null;
}
