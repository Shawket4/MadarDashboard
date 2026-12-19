/* eslint-disable */
// @ts-nocheck

/**
 * What a poster run did.
 */
export interface PosterRunResult {
  /** How many entries it posted. */
  entries_posted: number;
  /**
     * The day the books are posted through.
     * @nullable
     */
  through?: string | null;
  /** How long it took, in milliseconds. */
  took_ms: number;
  /** How many documents remain unposted. */
  unposted: number;
}
