/* eslint-disable */
// @ts-nocheck

/**
 * `PUT /accounting/orgs/{org_id}/settings`. Every field optional; an absent
 * field is unchanged and `lock_date: null` clears the lock.
 */
export interface UpdateAccountingSettings {
  /**
     * The month (1 to 12) the fiscal year starts in.
     * @nullable
     */
  fiscal_year_start_month?: number | null;
  /**
     * The lock date; `null` clears it.
     * @nullable
     */
  lock_date?: string | null;
  /**
     * The accounting start date (refused once entries exist).
     * @nullable
     */
  start_date?: string | null;
}
