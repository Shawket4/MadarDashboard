/* eslint-disable */
// @ts-nocheck
import type { EntryKind } from './entryKind';
import type { EntryStatus } from './entryStatus';
import type { JournalLine } from './journalLine';
import type { SourceType } from './sourceType';

/**
 * A journal entry.
 */
export interface JournalEntry {
  /**
     * The location of a day-stream entry.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * The location's name.
     * @nullable
     */
  branch_name?: string | null;
  /** When it was created. */
  created_at: string;
  /**
     * Who created it (absent for the poster).
     * @nullable
     */
  created_by?: string | null;
  /**
     * That person's name.
     * @nullable
     */
  created_by_name?: string | null;
  /** The accounting date. */
  date: string;
  /**
     * When the event happened, if the entry was moved past the lock date.
     * @nullable
     */
  event_date?: string | null;
  /** The entry. */
  id: string;
  /** What kind of entry. */
  kind: EntryKind;
  /** The lines (empty in lists). */
  lines: JournalLine[];
  /**
     * The memo.
     * @nullable
     */
  memo?: string | null;
  /**
     * The number, minted at posting (absent on a draft).
     * @nullable
     */
  number?: number | null;
  /** The organisation. */
  org_id: string;
  /**
     * When it was posted.
     * @nullable
     */
  posted_at?: string | null;
  /**
     * Who posted it.
     * @nullable
     */
  posted_by?: string | null;
  /**
     * That person's name.
     * @nullable
     */
  posted_by_name?: string | null;
  /**
     * The reference (`JE-12`), absent on a draft.
     * @nullable
     */
  ref?: string | null;
  /**
     * The entry that reversed this one.
     * @nullable
     */
  reversed_by_id?: string | null;
  /**
     * That entry's reference.
     * @nullable
     */
  reversed_by_ref?: string | null;
  /**
     * The entry this one reverses.
     * @nullable
     */
  reverses_id?: string | null;
  /**
     * That entry's reference.
     * @nullable
     */
  reverses_ref?: string | null;
  /**
     * The source document or day stream.
     * @nullable
     */
  source_id?: string | null;
  /**
     * The source's display reference (`BL-124`, `Branch A · 2026-12-19`).
     * @nullable
     */
  source_ref?: string | null;
  source_type?: SourceType | null;
  /**
     * Which posting of the source this is (1, 2, ...).
     * @nullable
     */
  source_version?: number | null;
  /** Where it is in its life. */
  status: EntryStatus;
  /** The sum of the debits. */
  total: number;
}
