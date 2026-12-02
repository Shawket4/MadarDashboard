/* eslint-disable */
// @ts-nocheck

/**
 * A dose group's rule, in the numbers a person reads (`17.5`), not in ticks.
 */
export interface GroupAmount {
  /**
     * How many decimal places an amount has: 0 (whole) or 1 (to a tenth).
     * Every number of the rule has at most this many.
     * @minimum 0
     */
  decimals?: number;
  /** Where the dial starts when a size names no amount of its own. */
  default: number;
  max: number;
  /** The least a dose may be. 0 lets the drink be made without. */
  min?: number;
  /** The dial moves in multiples of this, counted from `min` (1, 0.5, 0.1…). */
  step?: number;
  /**
     * What one unit is called on the till and the chit ("g"). Display only.
     * @nullable
     */
  unit?: string | null;
}
