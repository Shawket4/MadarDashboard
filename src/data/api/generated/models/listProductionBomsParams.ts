/* eslint-disable */
// @ts-nocheck

export type ListProductionBomsParams = {
  /** Only this product's versions. */
  output_item_id?: string;
  /** Include versions that are not active (default: active only). */
  include_inactive?: boolean;
  /** Show costs at this location (else the org's cost). */
  branch_id?: string;
};
