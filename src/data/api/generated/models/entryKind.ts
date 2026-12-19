/* eslint-disable */
// @ts-nocheck

/**
 * What kind of entry a delta is.
 */
export type EntryKind = typeof EntryKind[keyof typeof EntryKind];


export const EntryKind = {
  original: 'original',
  adjustment: 'adjustment',
  reversal: 'reversal',
  manual: 'manual',
  opening: 'opening',
} as const;
