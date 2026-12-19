/* eslint-disable */
// @ts-nocheck

export type ProductionReportConsumptionParams = {
  from?: string;
  to?: string;
  /** One producing location; default every one the caller may read. */
  branch_id?: string;
  /** One product. */
  output_item_id?: string;
};
