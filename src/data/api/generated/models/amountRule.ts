/* eslint-disable */
// @ts-nocheck
import type { Level } from './level';
import type { RecipeLine } from './recipeLine';
import type { Untouched } from './untouched';

/**
 * The rule of an amount choice. Decimals are not stated: they follow the
 * numbers (any tenth → 1, else 0; a hundredth is an error).
 */
export interface AmountRule {
  if_untouched: Untouched;
  max: number;
  min: number;
  /** The price of ONE unit, piastres (the unit option's price). */
  price_per_unit?: number;
  /** Where the dial starts (stored `amount_default`). */
  start: number;
  step: number;
  /** The choice's own named levels (the organisation's). */
  stops?: Level[];
  /** @nullable */
  unit?: string | null;
  /** @nullable */
  unit_ar?: string | null;
  /**
     * The hidden unit option's id (read only; the server creates and keeps
     * it). Absent on a choice not saved yet.
     * @nullable
     */
  unit_option_id?: string | null;
  /** What ONE unit deducts (the unit option's recipe). */
  unit_recipe?: RecipeLine[];
}
