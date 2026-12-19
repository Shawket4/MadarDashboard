/* eslint-disable */
// @ts-nocheck

/**
 * `POST /accounting/entries/{id}/reverse`.
 */
export interface ReverseJournalEntry {
  /**
     * The reversal's date (default today in the branch's zone).
     * @nullable
     */
  date?: string | null;
  /** Why (not blank). */
  reason: string;
}
