/* eslint-disable */
// @ts-nocheck
import type { Role } from './role';

/**
 * One line of a journal entry.
 */
export interface JournalLine {
  /** The account's code. */
  account_code: string;
  /** The account. */
  account_id: string;
  /** The account's name in the caller's language. */
  account_name: string;
  /**
     * The location the line belongs to.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * The location's name.
     * @nullable
     */
  branch_name?: string | null;
  /** The credit amount (0 on a debit line). */
  credit: number;
  /** The debit amount (0 on a credit line). */
  debit: number;
  /** The line. */
  id: string;
  /**
     * A line note.
     * @nullable
     */
  label?: string | null;
  /** Its order in the entry. */
  position: number;
  role?: Role | null;
  /**
     * The supplier the line belongs to.
     * @nullable
     */
  supplier_id?: string | null;
  /**
     * The supplier's name.
     * @nullable
     */
  supplier_name?: string | null;
}
