/* eslint-disable */
// @ts-nocheck

export type DifferenceState = typeof DifferenceState[keyof typeof DifferenceState];


export const DifferenceState = {
  open: 'open',
  resolved: 'resolved',
} as const;
