/* eslint-disable */
// @ts-nocheck

/**
 * A supplier document's lifecycle: draft, posted, reversed (by a counter document) or cancelled (a draft only).
 */
export type DocStatus = typeof DocStatus[keyof typeof DocStatus];


export const DocStatus = {
  draft: 'draft',
  posted: 'posted',
  reversed: 'reversed',
  cancelled: 'cancelled',
} as const;
