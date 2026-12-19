/* eslint-disable */
// @ts-nocheck

/**
 * What an account is for, inside its type. Drives the statements' sections
 * and which mapping role may point at it.
 */
export type Subtype = typeof Subtype[keyof typeof Subtype];


export const Subtype = {
  cash: 'cash',
  bank: 'bank',
  clearing: 'clearing',
  receivable: 'receivable',
  inventory: 'inventory',
  vat_input: 'vat_input',
  current_asset: 'current_asset',
  fixed_asset: 'fixed_asset',
  payable: 'payable',
  grni: 'grni',
  vat_output: 'vat_output',
  current_liability: 'current_liability',
  long_term_liability: 'long_term_liability',
  equity: 'equity',
  retained_earnings: 'retained_earnings',
  opening_balance: 'opening_balance',
  sales: 'sales',
  contra_sales: 'contra_sales',
  other_income: 'other_income',
  cost_of_sales: 'cost_of_sales',
  operating_expense: 'operating_expense',
  other_expense: 'other_expense',
} as const;
