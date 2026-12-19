/* eslint-disable */
// @ts-nocheck
import type { EntryKind } from './entryKind';
import type { JournalLineInput } from './journalLineInput';

/**
 * `POST /accounting/orgs/{org_id}/entries`: a manual entry.
 */
export interface CreateJournalEntry {
  /**
     * A client reference that makes a retried create harmless.
     * @nullable
     */
  client_ref?: string | null;
  /** The accounting date. */
  date: string;
  kind?: EntryKind | null;
  /** The lines. */
  lines: JournalLineInput[];
  /**
     * The memo.
     * @nullable
     */
  memo?: string | null;
  /**
     * Post it now (needs `accounting.entries.post`); otherwise it stays a draft.
     * @nullable
     */
  post?: boolean | null;
}
