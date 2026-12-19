/* eslint-disable */
// @ts-nocheck
import type { BomLineInput } from './bomLineInput';

/**
 * `POST /production/boms/{id}/versions`.
 */
export interface CreateBomVersionRequest {
  /** @nullable */
  client_ref?: string | null;
  /** @nullable */
  extra_cost_per_batch?: number | null;
  lines: BomLineInput[];
  /** @nullable */
  note?: string | null;
  output_qty: number;
}
