/* eslint-disable */
// @ts-nocheck

export type ListCustomersParams = {
  /** Matches name (contains) or phone (digits). */
  q?: string;
  /** `true` = loyalty members only, `false` = non-members only. */
  member?: boolean;
  /**
   * Only customers that first came from this source (`pos`, `online`,
   * `loyalty`, `booking`, `table_qr`, `aggregator`, `dashboard`).
   */
  source?: string;
  /** Default 100, at most 500. */
  limit?: number;
  offset?: number;
  /**
   * `recent` (default): latest activity first, the list on screen.
   * `created`: oldest first, an order no new activity changes, for a file
   * walked page by page: a customer who ordered mid-walk used to repeat in
   * the file and push another out of it (sweep 2026-12-12, WEB-U14).
   */
  sort?: string;
  /**
   * With `sort=created`: continue after this row, `<created_at>,<id>` of
   * the last one received (a keyset walk; `offset` is then ignored). A row
   * that leaves the list mid-walk (merged, erased, a member joining during a
   * non-members export) can no longer push another out of the file, as it
   * could with offsets (review F6).
   */
  after?: string;
};
