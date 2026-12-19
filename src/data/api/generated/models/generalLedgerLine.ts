/* eslint-disable */
// @ts-nocheck
import type { EntryKind } from './entryKind';
import type { SourceType } from './sourceType';

/**
 * One line of an account's ledger.
 */
export interface GeneralLedgerLine {
  /** The running balance, signed by the account's normal side. */
  balance: number;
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
  /** The entry. */
  entry_id: string;
  /**
     * Its reference (`JE-12`).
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
