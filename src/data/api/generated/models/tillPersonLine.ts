/* eslint-disable */
// @ts-nocheck

/**
 * One person's share of a till's sold sales (`madar_till::report::PersonLine`),
 * named.
 */
export interface TillPersonLine {
  /**
     * Their name (`users.name`); `null` when there is no such person.
     * @nullable
     */
  name?: string | null;
  /**
     * The sales this person served. A sale split across people counts once
     * for each of them, so these may add up to more than the till's sales.
     */
  order_count: number;
  /**
     * The person picked at checkout, else whoever was signed in; `null` for
     * sales with nobody on them.
     * @nullable
     */
  person_id?: string | null;
  /**
     * Their tips; of a split sale, their part of the tip. The lines add up
     * to `total_tips`.
     */
  tips: number;
  /**
     * The sales' tenders (the payment summary's figure), minor units; of a
     * split sale, this person's own part. The lines add up to
     * `total_payments`.
     */
  total: number;
}
