/* eslint-disable */
// @ts-nocheck

export interface CostTrendReportRow {
  completed_on: string;
  cost_missing: boolean;
  good_qty: number;
  name: string;
  order_id: string;
  output_item_id: string;
  reference: string;
  unit: string;
  /** @nullable */
  unit_cost?: number | null;
}
