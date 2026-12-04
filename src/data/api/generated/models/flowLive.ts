/* eslint-disable */
// @ts-nocheck
import type { FlowUnit } from './flowUnit';

/**
 * A branch's orders in progress.
 */
export interface FlowLive {
  branch_id: string;
  /** The branch's switch. Off: `units` is empty. */
  enabled: boolean;
  /**
     * Minutes before a waiting unit shows as late (the branch's setting, or
     * the default).
     */
  late_after_minutes: number;
  /** The server's clock for this answer: waits are measured against it. */
  now: string;
  /** Print the tracking QR on the receipt (read only while `enabled`). */
  receipt_qr: boolean;
  /**
     * Not yet handed over, oldest first: counter sales, dine-in rounds and
     * online orders.
     */
  units: FlowUnit[];
}
