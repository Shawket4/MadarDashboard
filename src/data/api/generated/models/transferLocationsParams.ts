/* eslint-disable */
// @ts-nocheck

export type TransferLocationsParams = {
  /**
   * List factories too (Release D). Absent = false: an older dashboard
   * reads every kind but `warehouse` as a selling branch, so it never
   * sees a factory.
   */
  include_factories?: boolean;
};
