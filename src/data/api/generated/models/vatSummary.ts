/* eslint-disable */
// @ts-nocheck
import type { VatMonth } from './vatMonth';

/**
 * `GET .../reports/vat`.
 */
export interface VatSummary {
  /**
     * The location filter.
     * @nullable
     */
  branch_id?: string | null;
  /** First day. */
  from: string;
  /** Σ input VAT. */
  input_vat: number;
  /** One row per month. */
  months: VatMonth[];
  /** Output less input. */
  net_due: number;
  /** Σ output VAT. */
  output_vat: number;
  /** Last day. */
  to: string;
}
