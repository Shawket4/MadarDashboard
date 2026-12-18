/* eslint-disable */
// @ts-nocheck

/**
 * What leaves stock when the choice is chosen.
 */
export type StockEffect = typeof StockEffect[keyof typeof StockEffect];


export const StockEffect = {
  none: 'none',
  recipe: 'recipe',
  replace: 'replace',
} as const;
