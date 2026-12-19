/* eslint-disable */
// @ts-nocheck

/**
 * `GET /accounting/orgs/{org_id}/settings`: the books' state. The first call
 * seeds the chart of accounts.
 */
export interface AccountingSettings {
  /** How many posted or reversed entries exist. */
  entries_count: number;
  /** The month (1 to 12) the fiscal year starts in. */
  fiscal_year_start_month: number;
  /**
     * The poster's last error, if its last run failed.
     * @nullable
     */
  last_error?: string | null;
  /**
     * When the poster last ran for this org.
     * @nullable
     */
  last_run_at?: string | null;
  /**
     * The lock date: no entry may be dated on or before it.
     * @nullable
     */
  lock_date?: string | null;
  /** The organisation. */
  org_id: string;
  /**
     * The last day every automatic stream is fully posted through.
     * @nullable
     */
  posted_through?: string | null;
  /** True once a start date is set (the poster only works for set-up orgs). */
  set_up: boolean;
  /**
     * The accounting start date: nothing before it is posted.
     * @nullable
     */
  start_date?: string | null;
  /** The chart template the books were seeded from (`eg_fnb_v1`). */
  template: string;
  /** How many documents are on the not-posted list. */
  unposted_count: number;
}
