/* eslint-disable */
// @ts-nocheck

export type TableHistoryParams = {
  /**
   * Inclusive lower bound; defaults to 30 days back.
   * @nullable
   */
  from?: string | null;
  /**
   * Exclusive upper bound; defaults to now.
   * @nullable
   */
  to?: string | null;
};
