/* eslint-disable */
// @ts-nocheck
import type { JournalEntry } from './journalEntry';

/**
 * A page of journal entries.
 */
export interface JournalEntryPage {
  /** The entries (without lines). */
  items: JournalEntry[];
  /** How many entries match in all. */
  total: number;
}
