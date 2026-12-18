/* eslint-disable */
// @ts-nocheck

/**
 * A named level on the dial ("Mazboot" at 1 tsp). Real units, like every
 * amount of the document.
 */
export interface Level {
  amount: number;
  label: string;
  /** @nullable */
  label_ar?: string | null;
}
