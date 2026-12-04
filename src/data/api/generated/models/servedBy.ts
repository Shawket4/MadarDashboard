/* eslint-disable */
// @ts-nocheck

/**
 * Units of a line served by one person, with their name.
 */
export interface ServedBy {
  /**
     * The person's name; `null` when they are gone.
     * @nullable
     */
  name?: string | null;
  person: string;
  units: number;
}
