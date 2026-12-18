/* eslint-disable */
// @ts-nocheck

/**
 * An option's price or availability at a branch, on a channel, or both
 * (`menu_price_overrides`, `target_type = 'modifier_option'`): branch_channel
 * > branch > channel > the option's own price.
 */
export interface OptionPrice {
  /** @nullable */
  branch_id?: string | null;
  /**
     * `in_mall` | `outside` | `umbrella` | `pickup`.
     * @nullable
     */
  channel?: string | null;
  /**
     * Absent = available.
     * @nullable
     */
  is_available?: boolean | null;
  option_id: string;
  /**
     * Piastres; absent = the option's own price.
     * @nullable
     */
  price?: number | null;
}
