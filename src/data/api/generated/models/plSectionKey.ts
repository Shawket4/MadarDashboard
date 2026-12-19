/* eslint-disable */
// @ts-nocheck

/**
 * A profit-and-loss section.
 */
export type PlSectionKey = typeof PlSectionKey[keyof typeof PlSectionKey];


export const PlSectionKey = {
  revenue: 'revenue',
  cost_of_sales: 'cost_of_sales',
  operating_expenses: 'operating_expenses',
  other_income: 'other_income',
  other_expenses: 'other_expenses',
} as const;
