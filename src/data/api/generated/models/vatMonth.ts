/* eslint-disable */
// @ts-nocheck

/**
 * One month of the VAT summary.
 */
export interface VatMonth {
  /** VAT paid on purchases. */
  input_vat: number;
  /** The month (`2026-12`). */
  month: string;
  /** Output less input. */
  net_due: number;
  /** VAT charged on sales. */
  output_vat: number;
}
