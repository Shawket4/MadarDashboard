/* eslint-disable */
// @ts-nocheck
import type { TransferReceiptLine } from './transferReceiptLine';

/**
 * One receipt of (part of) a transfer.
 */
export interface TransferReceipt {
  at: string;
  by: string;
  by_name: string;
  id: string;
  lines: TransferReceiptLine[];
  /** @nullable */
  note?: string | null;
}
