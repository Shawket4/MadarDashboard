/* eslint-disable */
// @ts-nocheck

/**
 * What an amount choice sells when the teller does not touch the dial.
 */
export type Untouched = typeof Untouched[keyof typeof Untouched];


export const Untouched = {
  sell_start: 'sell_start',
  sell_none: 'sell_none',
} as const;
