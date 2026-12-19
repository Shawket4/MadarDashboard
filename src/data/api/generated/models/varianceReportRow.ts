/* eslint-disable */
// @ts-nocheck

export interface VarianceReportRow {
  actual: number;
  expected: number;
  name: string;
  orders: number;
  org_ingredient_id: string;
  output_item_id: string;
  output_name: string;
  unit: string;
  variance: number;
  /** @nullable */
  variance_value?: number | null;
}
