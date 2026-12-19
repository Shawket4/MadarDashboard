/* eslint-disable */
// @ts-nocheck
import type { EntryKind } from './entryKind';
import type { SourceType } from './sourceType';

/**
 * One line of the journal export.
 */
export interface JournalExportRow {
  /** The account's code. */
  account_code: string;
  /** The account's name. */
  account_name: string;
  /**
     * The location's name.
     * @nullable
     */
  branch_name?: string | null;
  /** The credit amount. */
  credit: number;
  /** The date. */
  date: string;
  /** The debit amount. */
  debit: number;
  /**
     * The entry's reference.
     * @nullable
     */
  entry_ref?: string | null;
  /** The entry's kind. */
  kind: EntryKind;
  /**
     * The line note.
     * @nullable
     */
  label?: string | null;
  /**
     * The entry's memo.
     * @nullable
     */
  memo?: string | null;
  /**
     * The source's display reference.
     * @nullable
     */
  source_ref?: string | null;
  source_type?: SourceType | null;
  /**
     * The supplier's name.
     * @nullable
     */
  supplier_name?: string | null;
}
