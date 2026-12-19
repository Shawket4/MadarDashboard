/* eslint-disable */
// @ts-nocheck

/**
 * One supplier's aging; `total` = the buckets minus `on_account`.
 */
export interface AgingRow {
  d1_30: number;
  d31_60: number;
  d61_90: number;
  d90_plus: number;
  not_due: number;
  on_account: number;
  supplier_id: string;
  supplier_name: string;
  total: number;
}
