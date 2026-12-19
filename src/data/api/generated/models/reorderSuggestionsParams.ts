/* eslint-disable */
// @ts-nocheck

export type ReorderSuggestionsParams = {
  /**
   * Also return the items that are low on the shelf but already covered by
   * what is on order or on the way, as `suggested_qty: 0, covered: true`.
   * Default false: only items that still need ordering.
   */
  include_covered?: boolean;
};
