/* eslint-disable */
// @ts-nocheck

/**
 * Output by product and day.
 */
export interface OutputReportRow {
  day: string;
  good_qty: number;
  name: string;
  output_item_id: string;
  unit: string;
  /** @nullable */
  value?: number | null;
}
