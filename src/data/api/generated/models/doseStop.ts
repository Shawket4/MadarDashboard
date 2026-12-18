/* eslint-disable */
// @ts-nocheck

/**
 * A named stop on a dose dial, in the numbers a person reads.
 */
export interface DoseStop {
  /** The amount, in the dial's units (`0.5`). */
  amount: number;
  /** Its name ("Mazboot"), read in English and every language without its own. */
  label: string;
  /**
     * Its Arabic name ("مظبوط").
     * @nullable
     */
  label_ar?: string | null;
}
