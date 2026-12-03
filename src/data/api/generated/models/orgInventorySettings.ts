/* eslint-disable */
// @ts-nocheck

export interface OrgInventorySettings {
  /**
     * Stock-count variance tolerance (percent). A row counted short of book
     * stock by at least this percent is flagged and needs a reason. A row
     * counted above book stock is flagged only at double the book or more.
     */
  stocktake_variance_threshold_pct: number;
}
