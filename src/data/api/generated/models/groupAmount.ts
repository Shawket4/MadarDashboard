/* eslint-disable */
// @ts-nocheck

/**
 * A dose group's rule.
 */
export interface GroupAmount {
  /** Where the dial starts when a size names no amount of its own. */
  default: number;
  max: number;
  /** The least a dose may be. 0 lets the drink be made without. */
  min?: number;
  /** The dial moves in multiples of this, counted from `min`. */
  step?: number;
  /**
     * What one unit is called on the till and the chit ("g"). Display only.
     * @nullable
     */
  unit?: string | null;
}
