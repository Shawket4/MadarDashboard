/* eslint-disable */
// @ts-nocheck

/**
 * What kind of choice it is.
 */
export type ChoiceKind = typeof ChoiceKind[keyof typeof ChoiceKind];


export const ChoiceKind = {
  list: 'list',
  amount: 'amount',
} as const;
