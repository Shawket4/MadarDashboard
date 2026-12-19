/* eslint-disable */
// @ts-nocheck
import type { JournalLineInput } from './journalLineInput';

/**
 * `PATCH /accounting/entries/{id}`: a draft only; `lines` replace the old ones.
 */
export interface UpdateJournalEntry {
  /**
     * The new date.
     * @nullable
     */
  date?: string | null;
  /**
     * The new lines (replace the old ones).
     * @nullable
     */
  lines?: JournalLineInput[] | null;
  /**
     * The new memo.
     * @nullable
     */
  memo?: string | null;
}
