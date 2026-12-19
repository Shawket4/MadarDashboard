/* eslint-disable */
// @ts-nocheck

export interface YieldReportRow {
  /** @nullable */
  avg_unit_cost?: number | null;
  good: number;
  name: string;
  orders: number;
  output_item_id: string;
  planned: number;
  scrap: number;
  scrap_rate: number;
  /** @nullable */
  total_cost?: number | null;
  unit: string;
  yield_ratio: number;
}
