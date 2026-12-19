/* eslint-disable */
// @ts-nocheck

export interface ConsumptionReportRow {
  name: string;
  org_ingredient_id: string;
  qty: number;
  unit: string;
  /** @nullable */
  value?: number | null;
}
