/* eslint-disable */
// @ts-nocheck
import type { EntryKind } from './entryKind';
import type { EntryStatus } from './entryStatus';
import type { SourceType } from './sourceType';

export type ListJournalEntriesParams = {
  /** Entries dated on or after this day. */
  from?: string;
  /** Entries dated on or before this day. */
  to?: string;
  /** Only this source type. */
  source_type?: SourceType;
  /** Only this kind. */
  kind?: EntryKind;
  /** Only this status. */
  status?: EntryStatus;
  /** Only entries with a line on this account. */
  account_id?: string;
  /** Only this location. */
  branch_id?: string;
  /** Search the reference, memo and source reference. */
  q?: string;
  /** Page size (default 50, max 500). */
  limit?: number;
  /** Rows to skip. */
  offset?: number;
};
