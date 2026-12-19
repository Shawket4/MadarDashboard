/* eslint-disable */
// @ts-nocheck

/**
 * A PO line's `price_source`: `auto` follows the price list (re-priced when
 * the quantity changes), `typed` is the user's own price and is never
 * overwritten.
 */
export type LinePriceSource = typeof LinePriceSource[keyof typeof LinePriceSource];


export const LinePriceSource = {
  auto: 'auto',
  typed: 'typed',
} as const;
