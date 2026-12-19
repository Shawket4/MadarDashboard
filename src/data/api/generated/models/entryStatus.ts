/* eslint-disable */
// @ts-nocheck

/**
 * Where a manual or automatic entry is in its life.
 */
export type EntryStatus = typeof EntryStatus[keyof typeof EntryStatus];


export const EntryStatus = {
  draft: 'draft',
  posted: 'posted',
  reversed: 'reversed',
} as const;
