/* eslint-disable */
// @ts-nocheck

/**
 * Where a quoted price came from.
 */
export type PriceSource = typeof PriceSource[keyof typeof PriceSource];


export const PriceSource = {
  price_list: 'price_list',
  last_price: 'last_price',
  none: 'none',
} as const;
